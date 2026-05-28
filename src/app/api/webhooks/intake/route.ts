import { NextRequest, NextResponse } from 'next/server'
import { createWebhookClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  // Validate shared secret from n8n
  const secret = req.headers.get('x-webhook-secret')
  if (!process.env.N8N_WEBHOOK_SECRET || secret !== process.env.N8N_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const {
    agency_id,
    full_name,
    email,
    phone,
    whatsapp_number,
    nationality,
    current_country,
    current_city,
    primary_role,
    years_experience,
    source,
    source_detail,
    cv_file_url,
    cv_raw_text,
  } = body as Record<string, string | number | null | undefined>

  if (!agency_id || !full_name) {
    return NextResponse.json({ error: 'agency_id and full_name are required' }, { status: 422 })
  }

  const supabase = await createWebhookClient()

  try {
    const payload = {
      agency_id:        agency_id as string,
      full_name:        full_name as string,
      email:            (email as string) ?? null,
      phone:            (phone as string) ?? null,
      whatsapp_number:  (whatsapp_number as string) ?? null,
      nationality:      (nationality as string) ?? null,
      current_country:  (current_country as string) ?? null,
      current_city:     (current_city as string) ?? null,
      primary_role:     (primary_role as string) ?? null,
      years_experience: (years_experience as number) ?? null,
      source:           (source as string) ?? 'whatsapp',
      source_detail:    (source_detail as string) ?? null,
      cv_file_url:      (cv_file_url as string) ?? null,
      cv_raw_text:      (cv_raw_text as string) ?? null,
      parse_status:     'pending',
      current_status:   'active',
      skills:           [],
      languages:        [],
      education:        [],
      work_history:     [],
      certifications:   [],
      parse_warnings:   [],
      tags:             [],
      consent_data_processing: false,
      consent_marketing:       false,
    }

    const { data: candidate, error: insertError } = await supabase
      .from('candidates')
      .insert(payload)
      .select('id')
      .single()

    if (insertError) throw new Error(insertError.message)

    const candidateId = (candidate as { id: string }).id

    // Audit log
    await supabase.from('audit_log').insert({
      agency_id,
      actor_type:  'system',
      actor_id:    'n8n',
      action:      'candidate_created',
      entity_type: 'candidate',
      entity_id:   candidateId,
      details:     { source, via: 'webhook' },
    })

    // Trigger CV parsing if we have raw text or a URL
    if (cv_raw_text || cv_file_url) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
      fetch(`${appUrl}/api/ai/parse-cv`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET ?? '',
        },
        body: JSON.stringify({ candidateId, cvUrl: cv_file_url, cvRawText: cv_raw_text }),
      }).catch(() => { /* non-blocking */ })
    }

    return NextResponse.json({ success: true, candidateId }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
