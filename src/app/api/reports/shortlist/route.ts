import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { triggerN8nWebhook } from '@/lib/n8n/webhooks'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const authClient = await createClient()
  const {
    data: { user },
  } = await authClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: {
    clientEmail?: string
    clientName?: string
    jobTitle?: string
    pdfUrl?: string
    agencyName?: string
    agencyId?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { clientEmail, clientName, jobTitle, pdfUrl, agencyName, agencyId } = body

  if (!clientEmail || !jobTitle || !pdfUrl) {
    return NextResponse.json(
      { error: 'clientEmail, jobTitle, and pdfUrl are required' },
      { status: 422 },
    )
  }

  const { ok } = await triggerN8nWebhook('/webhook/report-delivery', {
    clientEmail,
    clientName: clientName ?? '',
    jobTitle,
    pdfUrl,
    agencyName: agencyName ?? '',
    agencyId: agencyId ?? '',
  })

  return NextResponse.json({ success: true, n8nTriggered: ok })
}
