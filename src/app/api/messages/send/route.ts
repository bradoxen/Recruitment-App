import { NextRequest, NextResponse } from 'next/server'
import { createClient, createWebhookClient } from '@/lib/supabase/server'
import { triggerN8nWebhook } from '@/lib/n8n/webhooks'

export async function POST(req: NextRequest) {
  // Auth check
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: {
    candidateId?: string
    applicationId?: string
    channel?: string
    messageBody?: string
    subject?: string
    templateId?: string
    aiDrafted?: boolean
    agencyId?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { candidateId, applicationId, channel, messageBody, subject, templateId, aiDrafted = false, agencyId } = body

  if (!candidateId || !channel || !messageBody || !agencyId) {
    return NextResponse.json({ error: 'candidateId, channel, messageBody, and agencyId are required' }, { status: 422 })
  }

  const supabase = await createWebhookClient()

  // Get recruiter id from session
  const { data: recruiter } = await supabase
    .from('recruiters')
    .select('id')
    .eq('auth_user_id', user.id)
    .single()

  const recruiterId = (recruiter as { id: string } | null)?.id
  if (!recruiterId) return NextResponse.json({ error: 'Recruiter not found' }, { status: 403 })

  const now = new Date().toISOString()

  try {
    const { data: followUp, error: fuError } = await supabase
      .from('follow_ups')
      .insert({
        agency_id:          agencyId,
        candidate_id:       candidateId,
        application_id:     applicationId ?? null,
        channel,
        direction:          'outbound',
        template_id:        templateId ?? null,
        message_body:       messageBody,
        triggered_by:       recruiterId,
        ai_drafted:         aiDrafted,
        recruiter_approved: true,
        status:             'queued',
        created_at:         now,
      })
      .select('id')
      .single()

    if (fuError) throw fuError

    const followUpId = (followUp as { id: string }).id

    await supabase.from('audit_log').insert({
      agency_id:   agencyId,
      actor_type:  'recruiter',
      actor_id:    recruiterId,
      action:      'message_queued',
      entity_type: 'follow_up',
      entity_id:   followUpId,
      details: {
        candidate_id: candidateId,
        channel,
        ai_drafted:   aiDrafted,
        template_id:  templateId ?? null,
      },
    })

    // Trigger n8n — fire and forget, errors are non-fatal
    triggerN8nWebhook(process.env.N8N_FOLLOWUP_WEBHOOK ?? '/webhook/followup', {
      followUpId,
      candidateId,
      channel,
      messageBody,
      subject: subject ?? null,
      agencyId,
    }).catch((err) => console.warn('[n8n follow-up]', err))

    return NextResponse.json({ success: true, followUpId })
  } catch (err) {
    console.error('[messages/send]', err)
    return NextResponse.json({ error: 'Failed to queue message. Please try again.' }, { status: 500 })
  }
}
