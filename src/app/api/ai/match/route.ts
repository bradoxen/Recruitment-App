import { NextRequest, NextResponse } from 'next/server'
import { createClient, createWebhookClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai/client'
import type { Candidate, Job } from '@/lib/types/database'

export const runtime = 'nodejs'

const SYSTEM_PROMPT = `You are helping a recruiter understand how a candidate's profile relates to a job requirement. You are NOT deciding fit. You are providing a factual comparison the recruiter will use to make their own decision.

Return JSON:
{
  "alignment_points": [string],
  "gaps_or_unknowns": [string],
  "clarifying_questions": [string],
  "notes": string
}

Rules:
- Do not output a score, percentage, rank, or pass/fail.
- Do not say "good fit", "strong candidate", "weak candidate", "recommend", "not recommend", or similar evaluative language.
- State facts only: "Candidate has 4 years as RN; job requires minimum 3."
- If something is missing from the candidate profile, list it as a gap or unknown — never assume the candidate has or lacks a skill.
- Keep alignment_points and gaps_or_unknowns to 3-5 items each.
- Keep clarifying_questions to 2-3 practical questions the recruiter could ask the candidate to resolve unknowns.`

function buildCandidateText(c: Candidate): string {
  const lines: string[] = [
    `Name: ${c.full_name}`,
    c.primary_role ? `Current role: ${c.primary_role}` : '',
    c.years_experience != null ? `Years of experience: ${c.years_experience}` : '',
    c.skills.length > 0 ? `Skills: ${c.skills.join(', ')}` : '',
    c.languages.length > 0 ? `Languages: ${c.languages.map((l) => `${l.language} (${l.proficiency})`).join(', ')}` : '',
    c.certifications.length > 0 ? `Certifications: ${c.certifications.map((cert) => cert.name).join(', ')}` : '',
    c.nationality ? `Nationality: ${c.nationality}` : '',
    (c.current_city || c.current_country) ? `Location: ${[c.current_city, c.current_country].filter(Boolean).join(', ')}` : '',
    c.work_authorization ? `Work authorization: ${c.work_authorization}` : '',
    c.notice_period ? `Notice period: ${c.notice_period}` : '',
    c.willing_to_relocate != null ? `Willing to relocate: ${c.willing_to_relocate ? 'Yes' : 'No'}` : '',
    c.expected_salary != null ? `Expected salary: ${c.salary_currency ?? 'USD'} ${c.expected_salary.toLocaleString()}` : '',
  ]

  if (c.work_history.length > 0) {
    lines.push('Work history:')
    c.work_history.slice(0, 3).forEach((w) => {
      lines.push(`  - ${w.title} at ${w.company} (${w.start}–${w.end})`)
    })
  }

  if (c.education.length > 0) {
    lines.push('Education:')
    c.education.forEach((e) => {
      lines.push(`  - ${e.degree} at ${e.institution}${e.year ? ` (${e.year})` : ''}`)
    })
  }

  return lines.filter(Boolean).join('\n')
}

function buildJobText(j: Job): string {
  const lines: string[] = [
    `Title: ${j.title}`,
    j.role_category ? `Category: ${j.role_category}` : '',
    (j.location_city || j.location_country) ? `Location: ${[j.location_city, j.location_country].filter(Boolean).join(', ')}` : '',
    `Contract type: ${j.contract_type}`,
    j.min_experience_years != null ? `Minimum experience: ${j.min_experience_years} years` : '',
    j.required_skills.length > 0 ? `Required skills: ${j.required_skills.join(', ')}` : '',
    j.required_certifications.length > 0 ? `Required certifications: ${j.required_certifications.join(', ')}` : '',
    j.required_languages.length > 0 ? `Required languages: ${j.required_languages.join(', ')}` : '',
    j.nice_to_have ? `Nice to have: ${j.nice_to_have}` : '',
    (j.salary_min || j.salary_max)
      ? `Salary range: ${j.salary_currency} ${j.salary_min ?? '?'} – ${j.salary_max ?? '?'}`
      : '',
    j.job_description_full ? `Job description: ${j.job_description_full.slice(0, 800)}` : '',
  ]

  return lines.filter(Boolean).join('\n')
}

export async function POST(req: NextRequest) {
  // Auth: logged-in recruiter only (not available to n8n directly)
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: {
    candidateId?: string
    jobIds?: string[]
    jobId?: string
    candidateIds?: string[]
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const supabase = await createWebhookClient()

  // Build pairs list
  const pairs: Array<{ candidateId: string; jobId: string }> = []

  if (body.candidateId && body.jobIds?.length) {
    for (const jobId of body.jobIds) {
      pairs.push({ candidateId: body.candidateId, jobId })
    }
  } else if (body.jobId && body.candidateIds?.length) {
    for (const candidateId of body.candidateIds) {
      pairs.push({ candidateId, jobId: body.jobId })
    }
  } else {
    return NextResponse.json({ error: 'Provide candidateId+jobIds or jobId+candidateIds' }, { status: 422 })
  }

  // Fetch unique candidates and jobs
  const uniqueCandidateIds = Array.from(new Set(pairs.map((p) => p.candidateId)))
  const uniqueJobIds = Array.from(new Set(pairs.map((p) => p.jobId)))

  const [{ data: candidateRows }, { data: jobRows }] = await Promise.all([
    supabase.from('candidates').select('*').in('id', uniqueCandidateIds),
    supabase.from('jobs').select('*, client:clients(company_name)').in('id', uniqueJobIds),
  ])

  const candidateMap = new Map<string, Candidate>(
    ((candidateRows ?? []) as Candidate[]).map((c) => [c.id, c])
  )
  const jobMap = new Map<string, Job>(
    ((jobRows ?? []) as Job[]).map((j) => [j.id, j])
  )

  // Get agency_id for audit log from recruiter
  const { data: recruiterRow } = await supabase
    .from('recruiters')
    .select('id, agency_id')
    .eq('auth_user_id', user.id)
    .single()
  const agencyId = (recruiterRow as { id: string; agency_id: string } | null)?.agency_id ?? null
  const recruiterId = (recruiterRow as { id: string } | null)?.id ?? null

  // Process pairs in parallel (OpenAI calls)
  const results = await Promise.all(
    pairs.map(async ({ candidateId, jobId }) => {
      const candidate = candidateMap.get(candidateId)
      const job = jobMap.get(jobId)

      if (!candidate || !job) {
        return { candidateId, jobId, error: 'Not found' }
      }

      const clientName = (job as Job & { client?: { company_name: string } }).client?.company_name ?? null

      try {
        const completion = await openai.chat.completions.create({
          model: 'gpt-4o',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            {
              role: 'user',
              content: `CANDIDATE PROFILE:\n${buildCandidateText(candidate)}\n\nJOB REQUIREMENTS:\n${buildJobText(job)}`,
            },
          ],
        })

        const parsed = JSON.parse(completion.choices[0].message.content ?? '{}')

        // Audit log
        if (agencyId && recruiterId) {
          await supabase.from('audit_log').insert({
            agency_id:   agencyId,
            actor_type:  'ai',
            actor_id:    'openai',
            action:      'match_analysis_generated',
            entity_type: 'application',
            entity_id:   candidateId,
            details:     { candidateId, jobId, requested_by: recruiterId },
          })
        }

        return {
          candidateId,
          candidateName:        candidate.full_name,
          jobId,
          jobTitle:             job.title,
          clientName,
          alignmentPoints:      (parsed.alignment_points      ?? []) as string[],
          gaps:                 (parsed.gaps_or_unknowns       ?? []) as string[],
          clarifyingQuestions:  (parsed.clarifying_questions   ?? []) as string[],
          notes:                (parsed.notes                  ?? '')  as string,
        }
      } catch (err) {
        console.error('[match]', { candidateId, jobId }, err)
        return {
          candidateId,
          candidateName:       candidate.full_name,
          jobId,
          jobTitle:            job.title,
          clientName,
          alignmentPoints:     [],
          gaps:                [],
          clarifyingQuestions: [],
          notes:               '',
          error:               'Analysis failed for this pair',
        }
      }
    })
  )

  return NextResponse.json({ results })
}
