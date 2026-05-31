import { NextRequest, NextResponse } from 'next/server'
import { createClient, createWebhookClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai/client'
import type { Candidate, Job, Client } from '@/lib/types/database'

export const runtime = 'nodejs'

export interface CandidateProfile {
  candidateId: string
  candidateName: string
  profileSummary: string
  relevantQualifications: string[]
  languagesAndCerts: string
  availability: string
}

function buildSystemPrompt(
  clientCompany: string,
  jobTitle: string,
  jobLocation: string,
  requiredSkills: string[],
): string {
  return `You are drafting a client-facing shortlist report for ${clientCompany} regarding their open role: ${jobTitle} in ${jobLocation}.

Required skills for this role: ${requiredSkills.length ? requiredSkills.join(', ') : 'not specified'}

For each candidate provided, write a profile with exactly these JSON fields:
- "candidateId": copy the ID string exactly from input
- "candidateName": the candidate's full name
- "profileSummary": 3-4 sentences covering work background, key experience, and relevant experience for this role
- "relevantQualifications": array of 2-4 strings, each a bullet point mapping candidate experience to a job requirement
- "languagesAndCerts": one-line string listing languages and key certifications, or "Not specified"
- "availability": one-line string with availability date and salary expectation, or "Not specified"

Rules:
- Professional, neutral, factual language only
- Do NOT rank, score, or recommend candidates — present each one equally
- Do NOT use evaluative language: "strong candidate", "highly recommend", "best fit", "not suitable", "excellent"
- Do NOT compare candidates to each other
- Present candidates in the exact order provided
- Omit protected characteristics (age, gender, religion, marital status, physical appearance)
- Return a JSON object with a "profiles" array containing one object per candidate`
}

function buildCandidateBlock(c: Candidate): string {
  const langs = (c.languages ?? []).map((l) => `${l.language} (${l.proficiency})`).join(', ')
  const certs = (c.certifications ?? []).map((cert) => cert.name).join(', ')
  const salary = c.expected_salary
    ? `${c.salary_currency ?? 'USD'} ${c.expected_salary.toLocaleString()}/yr`
    : null
  const edu = (c.education ?? [])
    .map((e) => `${e.degree} — ${e.institution}${e.year ? ` (${e.year})` : ''}`)
    .join('; ')
  const work = (c.work_history ?? [])
    .slice(0, 3)
    .map((w) => `${w.title} at ${w.company} (${w.start}–${w.end})`)
    .join('; ')

  return `---
ID: ${c.id}
Name: ${c.full_name}
Primary Role: ${c.primary_role ?? 'Not specified'}
Years of Experience: ${c.years_experience != null ? String(c.years_experience) : 'Not specified'}
Skills: ${(c.skills ?? []).join(', ') || 'Not specified'}
Education: ${edu || 'Not specified'}
Work History: ${work || 'Not specified'}
Languages: ${langs || 'Not specified'}
Certifications: ${certs || 'Not specified'}
Current Location: ${[c.current_city, c.current_country].filter(Boolean).join(', ') || 'Not specified'}
Availability: ${
    c.availability_date
      ? new Date(c.availability_date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
      : (c.notice_period ?? 'Not specified')
  }
Salary Expectation: ${salary ?? 'Not specified'}
AI Summary: ${c.ai_summary ?? 'Not available'}`
}

export async function POST(req: NextRequest) {
  const authClient = await createClient()
  const {
    data: { user },
  } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: { jobId?: string; candidateIds?: string[]; clientId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { jobId, candidateIds, clientId } = body
  if (!jobId || !Array.isArray(candidateIds) || candidateIds.length === 0) {
    return NextResponse.json(
      { error: 'jobId and candidateIds[] are required' },
      { status: 422 },
    )
  }

  const supabase = await createWebhookClient()

  const { data: job, error: jobErr } = await supabase
    .from('jobs')
    .select('*, client:clients(*)')
    .eq('id', jobId)
    .single()

  if (jobErr || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  const j = job as Job & { client: Client | null }

  const { data: candidates, error: candErr } = await supabase
    .from('candidates')
    .select('*')
    .in('id', candidateIds)

  if (candErr || !candidates?.length) {
    return NextResponse.json({ error: 'Candidates not found' }, { status: 404 })
  }

  const ordered = candidateIds
    .map((id) => (candidates as Candidate[]).find((c) => c.id === id))
    .filter((c): c is Candidate => Boolean(c))

  const clientCompany = j.client?.company_name ?? 'the client'
  const jobTitle = j.title
  const jobLocation =
    [j.location_city, j.location_country].filter(Boolean).join(', ') || 'Not specified'

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: buildSystemPrompt(clientCompany, jobTitle, jobLocation, j.required_skills ?? []),
        },
        {
          role: 'user',
          content: `Generate shortlist profiles for ${ordered.length} candidate(s):\n\n${ordered.map(buildCandidateBlock).join('\n\n')}`,
        },
      ],
    })

    const raw = completion.choices[0].message.content ?? '{}'
    let result: { profiles?: CandidateProfile[] }
    try {
      result = JSON.parse(raw)
    } catch {
      return NextResponse.json(
        { error: 'AI returned invalid JSON. Please try again.' },
        { status: 500 },
      )
    }

    if (!Array.isArray(result.profiles)) {
      return NextResponse.json(
        { error: 'Unexpected AI response format. Please try again.' },
        { status: 500 },
      )
    }

    await supabase.from('audit_log').insert({
      agency_id:   j.agency_id,
      actor_type:  'ai',
      actor_id:    'openai',
      action:      'report_generated',
      entity_type: 'job',
      entity_id:   jobId,
      details:     {
        model:          'gpt-4o',
        candidate_ids:  candidateIds,
        client_id:      clientId ?? j.client_id,
        profiles_count: result.profiles.length,
      },
    })

    return NextResponse.json({ success: true, profiles: result.profiles })
  } catch (err) {
    console.error('[generate-report]', err)
    return NextResponse.json(
      { error: 'Report generation failed. Please try again.' },
      { status: 500 },
    )
  }
}
