import { NextRequest, NextResponse } from 'next/server'
import mammoth from 'mammoth'
// pdf-parse is a CJS module — use require to avoid ESM/CJS mismatch
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdf: (buf: Buffer) => Promise<{ text: string }> = require('pdf-parse')
import { createClient, createWebhookClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai/client'

export const runtime = 'nodejs'

const SYSTEM_PROMPT = `You are a CV parser for a recruitment agency. Extract structured information from the CV text below. Return ONLY valid JSON matching this schema:

{
  "full_name": string,
  "first_name": string | null,
  "last_name": string | null,
  "email": string | null,
  "phone": string | null,
  "whatsapp_number": string | null,
  "current_location": {"city": string | null, "country": string | null},
  "nationality": string | null,
  "date_of_birth": string | null,
  "gender": string | null,
  "years_experience": number | null,
  "primary_role": string | null,
  "skills": [string],
  "languages": [{"language": string, "proficiency": string}],
  "education": [{"degree": string, "institution": string, "year": string | null}],
  "work_history": [{"title": string, "company": string, "start": string, "end": string, "summary": string}],
  "certifications": [{"name": string, "issuer": string, "year": string | null, "expiry": string | null}],
  "work_authorization": string | null,
  "expected_salary": string | null,
  "notice_period": string | null,
  "willing_to_relocate": boolean | null,
  "parse_confidence": "high" | "medium" | "low",
  "parse_warnings": [string]
}

Rules:
- If a field is unclear or missing, return null. Never guess or infer.
- Do not infer demographic information not stated in the CV.
- Do not score, rank, or evaluate the candidate quality.
- For years_experience, calculate from work history dates if possible.
- Normalize phone numbers to include country code if visible.
- Set parse_confidence to "low" and explain in parse_warnings if the CV is poorly formatted, in an unusual language, image-only, or contains contradictions.
- Handle CVs in any language. Extract fields in English where possible, keep original names/institutions as-is.`

async function extractTextFromUrl(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to fetch CV file: HTTP ${res.status}`)

  const contentType = res.headers.get('content-type') ?? ''
  const buffer = Buffer.from(await res.arrayBuffer())
  const urlLower = url.toLowerCase().split('?')[0] // strip query params

  if (urlLower.endsWith('.pdf') || contentType.includes('pdf')) {
    const data = await pdf(buffer)
    return data.text
  }

  if (urlLower.endsWith('.docx') || contentType.includes('openxmlformats-officedocument.wordprocessingml')) {
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  }

  // Fallback: treat as plain text
  return buffer.toString('utf-8')
}

function parseSalaryNumber(val: string | null): number | null {
  if (!val) return null
  const digits = val.replace(/[^\d.]/g, '')
  const n = parseFloat(digits)
  return isNaN(n) ? null : n
}

function parseCurrency(val: string | null): string | null {
  if (!val) return null
  const match = val.match(/\b([A-Z]{3})\b/)
  return match ? match[1] : null
}

export async function POST(req: NextRequest) {
  // Auth: logged-in recruiter OR trusted server call (intake webhook)
  const webhookSecret = req.headers.get('x-webhook-secret')
  const isInternal = webhookSecret && webhookSecret === process.env.N8N_WEBHOOK_SECRET

  if (!isInternal) {
    const authClient = await createClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  let body: { candidateId?: string; cvUrl?: string; cvRawText?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { candidateId, cvUrl, cvRawText } = body
  if (!candidateId) {
    return NextResponse.json({ error: 'candidateId is required' }, { status: 422 })
  }
  if (!cvUrl && !cvRawText) {
    return NextResponse.json({ error: 'cvUrl or cvRawText is required' }, { status: 422 })
  }

  // Use service client for all DB writes (bypasses RLS)
  const supabase = await createWebhookClient()

  // Mark as parsing
  await supabase.from('candidates').update({ parse_status: 'parsing' }).eq('id', candidateId)

  try {
    // 1. Get CV text
    let rawText = cvRawText ?? ''
    if (!rawText && cvUrl) {
      rawText = await extractTextFromUrl(cvUrl)
    }

    if (!rawText.trim()) {
      throw new Error('Could not extract text from CV — file may be image-based or empty')
    }

    // 2. Call OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: rawText.slice(0, 15000) }, // cap to avoid token limits
      ],
    })

    const parsed = JSON.parse(completion.choices[0].message.content ?? '{}')

    const confidence: 'high' | 'medium' | 'low' = parsed.parse_confidence ?? 'medium'
    const warnings: string[] = parsed.parse_warnings ?? []

    // 3. Fetch current candidate to do null-safe merging
    const { data: existing } = await supabase
      .from('candidates')
      .select('full_name, first_name, last_name, email, phone, whatsapp_number')
      .eq('id', candidateId)
      .single()

    const row = existing as {
      full_name: string | null
      first_name: string | null
      last_name: string | null
      email: string | null
      phone: string | null
      whatsapp_number: string | null
    } | null

    const salaryStr: string | null = parsed.expected_salary ?? null

    const update: Record<string, unknown> = {
      // Only overwrite name/contact if currently null (don't clobber recruiter data)
      full_name:        (!row?.full_name       && parsed.full_name)       ? parsed.full_name       : undefined,
      first_name:       (!row?.first_name      && parsed.first_name)      ? parsed.first_name      : undefined,
      last_name:        (!row?.last_name       && parsed.last_name)       ? parsed.last_name       : undefined,
      email:            (!row?.email           && parsed.email)           ? parsed.email           : undefined,
      phone:            (!row?.phone           && parsed.phone)           ? parsed.phone           : undefined,
      whatsapp_number:  (!row?.whatsapp_number && parsed.whatsapp_number) ? parsed.whatsapp_number : undefined,

      // Always update parsed fields
      nationality:      parsed.nationality      ?? null,
      current_country:  parsed.current_location?.country ?? null,
      current_city:     parsed.current_location?.city    ?? null,
      date_of_birth:    parsed.date_of_birth   ?? null,
      gender:           parsed.gender           ?? null,
      years_experience: parsed.years_experience ?? null,
      primary_role:     parsed.primary_role     ?? null,
      skills:           parsed.skills           ?? [],
      languages:        parsed.languages        ?? [],
      education:        parsed.education        ?? [],
      work_history:     parsed.work_history     ?? [],
      certifications:   parsed.certifications   ?? [],
      work_authorization: parsed.work_authorization ?? null,
      expected_salary:  parseSalaryNumber(salaryStr),
      salary_currency:  parseCurrency(salaryStr),
      notice_period:    parsed.notice_period    ?? null,
      willing_to_relocate: parsed.willing_to_relocate ?? null,
      cv_raw_text:      rawText,
      ai_parse_data:    parsed,
      parse_status:     confidence === 'low' ? 'needs_review' : 'parsed',
      parse_warnings:   warnings,
    }

    // Strip undefined values
    Object.keys(update).forEach((k) => update[k] === undefined && delete update[k])

    await supabase.from('candidates').update(update).eq('id', candidateId)

    // 4. Audit log
    const { data: candidateRow } = await supabase
      .from('candidates')
      .select('agency_id')
      .eq('id', candidateId)
      .single()
    const agencyId = (candidateRow as { agency_id: string } | null)?.agency_id ?? null

    await supabase.from('audit_log').insert({
      agency_id:   agencyId,
      actor_type:  'ai',
      actor_id:    'openai',
      action:      'cv_parsed',
      entity_type: 'candidate',
      entity_id:   candidateId,
      details:     { parse_confidence: confidence, warnings_count: warnings.length },
    })

    // 5. Auto-generate summary (fire-and-forget)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    fetch(`${appUrl}/api/ai/summary`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET ?? '',
      },
      body: JSON.stringify({ candidateId }),
    }).catch(() => { /* non-blocking */ })

    return NextResponse.json({ success: true, parseConfidence: confidence, warningsCount: warnings.length })
  } catch (err) {
    console.error('[parse-cv]', err)

    await supabase.from('candidates').update({ parse_status: 'failed' }).eq('id', candidateId)

    // Audit log the failure
    await supabase.from('audit_log').insert({
      agency_id:   null,
      actor_type:  'ai',
      actor_id:    'openai',
      action:      'cv_parse_failed',
      entity_type: 'candidate',
      entity_id:   candidateId,
      details:     { error: err instanceof Error ? err.message : 'Unknown error' },
    })

    return NextResponse.json(
      { error: 'CV parsing failed. Please try again or enter details manually.' },
      { status: 500 }
    )
  }
}
