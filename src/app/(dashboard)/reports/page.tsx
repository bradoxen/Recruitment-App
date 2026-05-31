import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ShortlistBuilder } from '@/components/reports/ShortlistBuilder'

export const metadata = { title: 'Reports — ProStaff' }

export default async function ReportsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Primary lookup by auth_user_id
  let { data: recruiterRaw } = await supabase
    .from('recruiters')
    .select('id,agency_id,full_name')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  // Email fallback — handles seed data where auth_user_id wasn't linked yet
  if (!recruiterRaw && user.email) {
    const { data: byEmail } = await supabase
      .from('recruiters')
      .select('id,agency_id,full_name')
      .eq('email', user.email)
      .maybeSingle()
    if (byEmail) {
      recruiterRaw = byEmail
      // Auto-link is handled client-side by use-current-recruiter hook
    }
  }

  const recruiter = recruiterRaw as { id: string; agency_id: string; full_name: string } | null

  if (!recruiter) {
    return (
      <div>
        <h1 className="text-xl font-bold mb-4" style={{ color: 'var(--brand-text-primary)' }}>Reports</h1>
        <div className="rounded-xl border bg-amber-50 border-amber-200 p-6 max-w-lg">
          <p className="font-semibold text-amber-900 mb-1">No recruiter profile found</p>
          <p className="text-sm text-amber-800">
            Your account ({user.email}) isn&apos;t linked to a recruiter record.
            Run <code className="bg-amber-100 px-1 rounded">npm run seed -- --force</code> to set up demo data,
            or create a recruiter record in Settings with this email address.
          </p>
        </div>
      </div>
    )
  }

  const { data: agencyRaw } = await supabase
    .from('agencies')
    .select('id,name')
    .eq('id', recruiter.agency_id)
    .maybeSingle()

  const agency = agencyRaw as { id: string; name: string } | null

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>
          Reports
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
          Build and send client-ready candidate shortlist reports.
        </p>
      </div>

      <ShortlistBuilder
        agencyId={recruiter.agency_id}
        recruiterId={recruiter.id}
        agencyName={agency?.name ?? 'ProStaff'}
      />
    </div>
  )
}
