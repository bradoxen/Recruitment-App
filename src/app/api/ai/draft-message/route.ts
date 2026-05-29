import { NextRequest, NextResponse } from 'next/server'
import { createClient, createWebhookClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai/client'
import type { Candidate } from '@/lib/types/database'

export const runtime = 'nodejs'

function buildSystemPrompt(channel: string, agencyName: string, purpose: string): string {
  return `You are drafting a short, friendly ${channel} message from a recruiter at ${agencyName} to a candidate.

Purpose: ${purpose}

Constraints:
- Maximum 500 characters for WhatsApp, 1500 characters for email
- Warm, professional tone
- Use the candidate's first name once at the start
- Include a single clear call-to-action
- For WhatsApp: conversational, 2-3 short paragraphs max, max 1-2 emojis
- For email: include a subject line on the first line prefixed with "Subject: " then a blank line then the body
- Do not make promises about job outcomes, salary, or timelines
- Do not request sensitive personal data via message — direct to secure upload link if documents are needed
- Do not use phrases like "strong candidate", "good fit", "recommend", "not suitable"
- Return only the message text, no meta-commentary`
}

export async function POST(req: NextRequest) {
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: {
    candidateId?: string
    channel?: string
    purpose?: string
    templateBody?: string
    context?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { candidateId, channel = 'whatsapp', purpose = 'follow_up_nudge', templateBody, context } = body
  if (!candidateId) return NextResponse.json({ error: 'candidateId is required' }, { status: 422 })

  const supabase = await createWebhookClient()

  const { data: candidate, error: candError } = await supabase
    .from('candidates')
    .select('full_name, first_name, agency_id')
    .eq('id', candidateId)
    .single()

  if (candError || !candidate) {
    return NextResponse.json({ error: 'Candidate not found' }, { status: 404 })
  }

  const c = candidate as Pick<Candidate, 'full_name' | 'first_name' | 'agency_id'>

  const { data: agency } = await supabase
    .from('agencies')
    .select('name')
    .eq('id', c.agency_id)
    .single()

  const agencyName = (agency as { name: string } | null)?.name ?? 'our agency'
  const firstName = c.first_name ?? c.full_name.split(' ')[0]

  const userMessage = templateBody
    ? `Rewrite this message more naturally while keeping the same information:\n\n${templateBody}`
    : `Draft a ${purpose.replace(/_/g, ' ')} message for candidate ${firstName}.${context ? `\n\nContext: ${context}` : ''}`

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.5,
      messages: [
        { role: 'system', content: buildSystemPrompt(channel, agencyName, purpose) },
        { role: 'user', content: userMessage },
      ],
    })

    const raw = completion.choices[0].message.content?.trim() ?? ''

    let draftMessage = raw
    let subject: string | undefined

    if (channel === 'email' && raw.startsWith('Subject:')) {
      const lines = raw.split('\n')
      subject = lines[0].replace(/^Subject:\s*/i, '').trim()
      draftMessage = lines.slice(1).join('\n').replace(/^\n+/, '').trim()
    }

    await supabase.from('audit_log').insert({
      agency_id:   c.agency_id,
      actor_type:  'ai',
      actor_id:    'openai',
      action:      'message_drafted',
      entity_type: 'candidate',
      entity_id:   candidateId,
      details:     { model: 'gpt-4o-mini', channel, purpose },
    })

    return NextResponse.json({ success: true, draftMessage, subject })
  } catch (err) {
    console.error('[draft-message]', err)
    return NextResponse.json({ error: 'Draft generation failed. Please try again.' }, { status: 500 })
  }
}
