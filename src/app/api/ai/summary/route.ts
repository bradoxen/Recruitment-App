import { NextRequest, NextResponse } from 'next/server'
import { createClient, createWebhookClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai/client'
import type { Candidate } from '@/lib/types/database'

export const runtime = 'nodejs'

const SYSTEM_PROMPT = `You are summarizing a candidate profile for a recruiter who will spend 30 seconds reading this before deciding whether to look closer.

Write 3-5 sentences in plain professional English.

Cover: current role and total experience, most recent relevant employer and tenure, 2-3 standout skills or certifications, location and work authorization status, languages spoken, and anything notable (salary expectation, notice period, relocation willingness) if available.

Do NOT:
- Recommend whether to hire or reject
- Assign any score, grade, or ranking
- Use phrases like "strong candidate", "good fit", "ideal for"
- Make assumptions beyond what is in the profile data
- Reference protected characteristics (age, marital status, religion, ethnicity, disability) even if present in the data
- Use bullet points — write flowing prose`

function buildCandidateContext(c: Candidate): string {
  const parts: string[] = []

  parts.push(`Name: ${c.full_name}`)
  if (c.primary_role) parts.push(`Role: ${c.primary_role}`)
  if (c.years_experience != null) parts.push(`Years of experience: ${c.years_experience}`)
  if (c.current_city || c.current_country) {
    parts.push(`Location: ${[c.current_city, c.current_country].filter(Boolean).join(', ')}`)
  }
  if (c.nationality) parts.push(`Nationality: ${c.nationality}`)
  if (c.work_authorization) parts.push(`Work authorization: ${c.work_authorization}`)
  if (c.notice_period) parts.push(`Notice period: ${c.notice_period}`)
  if (c.willing_to_relocate != null) parts.push(`Willing to relocate: ${c.willing_to_relocate ? 'Yes' : 'No'}`)
  if (c.expected_salary != null) {
    parts.push(`Expected salary: ${c.salary_currency ?? 'USD'} ${c.expected_salary.toLocaleString()}`)
  }

  if (c.skills.length > 0) parts.push(`Skills: ${c.skills.slice(0, 15).join(', ')}`)

  if (c.languages.length > 0) {
    parts.push(`Languages: ${c.languages.map((l) => `${l.language} (${l.proficiency})`).join(', ')}`)
  }

  if (c.certifications.length > 0) {
    parts.push(`Certifications: ${c.certifications.map((cert) => cert.name).join(', ')}`)
  }

  if (c.work_history.length > 0) {
    parts.push('Work history:')
    c.work_history.slice(0, 4).forEach((w) => {
      parts.push(`  - ${w.title} at ${w.company} (${w.start} – ${w.end})${w.summary ? ': ' + w.summary.slice(0, 200) : ''}`)
    })
  }

  if (c.education.length > 0) {
    parts.push('Education:')
    c.education.forEach((e) => {
      parts.push(`  - ${e.degree} at ${e.institution}${e.year ? ` (${e.year})` : ''}`)
    })
  }

  return parts.join('\n')
}

export async function POST(req: NextRequest) {
  // Auth: logged-in recruiter OR trusted server call
  const webhookSecret = req.headers.get('x-webhook-secret')
  const isInternal = webhookSecret && webhookSecret === process.env.N8N_WEBHOOK_SECRET

  if (!isInternal) {
    const authClient = await createClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  let body: { candidateId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { candidateId } = body
  if (!candidateId) {
    return NextResponse.json({ error: 'candidateId is required' }, { status: 422 })
  }

  const supabase = await createWebhookClient()

  try {
    const { data: candidate, error } = await supabase
      .from('candidates')
      .select('*')
      .eq('id', candidateId)
      .single()

    if (error || !candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 })
    }

    const c = candidate as Candidate
    const context = buildCandidateContext(c)

    if (!context.trim()) {
      return NextResponse.json({ error: 'Candidate has no profile data to summarize' }, { status: 422 })
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.3,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Candidate profile:\n\n${context}` },
      ],
    })

    const summary = completion.choices[0].message.content?.trim() ?? ''

    await supabase
      .from('candidates')
      .update({ ai_summary: summary })
      .eq('id', candidateId)

    await supabase.from('audit_log').insert({
      agency_id:   c.agency_id,
      actor_type:  'ai',
      actor_id:    'openai',
      action:      'summary_generated',
      entity_type: 'candidate',
      entity_id:   candidateId,
      details:     { model: 'gpt-4o-mini' },
    })

    return NextResponse.json({ success: true, summary })
  } catch (err) {
    console.error('[summary]', err)
    return NextResponse.json({ error: 'Summary generation failed. Please try again.' }, { status: 500 })
  }
}
