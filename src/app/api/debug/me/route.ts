// DEVELOPMENT ONLY — remove before production deployment
import { NextResponse } from 'next/server'
import { createClient, createWebhookClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET() {
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const supabase = await createWebhookClient()

  // Recruiter lookup by auth_user_id
  const { data: recruiterById } = await supabase
    .from('recruiters')
    .select('id,full_name,email,role,agency_id,is_active,auth_user_id')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  // Recruiter lookup by email (fallback check)
  const { data: recruiterByEmail } = user.email
    ? await supabase
        .from('recruiters')
        .select('id,full_name,email,role,agency_id,is_active,auth_user_id')
        .eq('email', user.email)
        .maybeSingle()
    : { data: null }

  const recruiter = recruiterById ?? recruiterByEmail
  const agencyId  = recruiter?.agency_id ?? null

  // Counts
  const counts: Record<string, number> = {}
  if (agencyId) {
    const tables = ['candidates', 'jobs', 'clients', 'applications', 'interviews', 'follow_ups', 'documents', 'audit_log'] as const
    await Promise.all(
      tables.map(async (t) => {
        const { count } = await supabase.from(t).select('id', { count: 'exact', head: true }).eq('agency_id', agencyId)
        counts[t] = count ?? 0
      }),
    )
  }

  return NextResponse.json({
    auth: {
      id:    user.id,
      email: user.email,
    },
    recruiter: recruiter
      ? {
          id:            recruiter.id,
          full_name:     recruiter.full_name,
          email:         recruiter.email,
          role:          recruiter.role,
          agency_id:     recruiter.agency_id,
          is_active:     recruiter.is_active,
          linked_by:     recruiterById ? 'auth_user_id' : 'email_fallback',
          auth_user_id:  recruiter.auth_user_id,
        }
      : null,
    agency_id: agencyId,
    counts:    agencyId ? counts : 'no agency found',
    diagnosis: !recruiter
      ? `No recruiter record found for auth_user_id=${user.id} or email=${user.email}. Run: npm run seed -- --force`
      : recruiterByEmail && !recruiterById
      ? `Recruiter found by email but auth_user_id not linked yet — will auto-link on next page load`
      : 'OK',
  })
}
