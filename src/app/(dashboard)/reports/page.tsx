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

  const { data: recruiterRaw } = await supabase
    .from('recruiters')
    .select('id,agency_id,full_name')
    .eq('auth_user_id', user.id)
    .single()

  const recruiter = recruiterRaw as { id: string; agency_id: string; full_name: string } | null
  if (!recruiter) redirect('/login')

  const { data: agencyRaw } = await supabase
    .from('agencies')
    .select('id,name')
    .eq('id', recruiter.agency_id)
    .single()

  const agency = agencyRaw as { id: string; name: string } | null

  return (
    <div>
      <div className="mb-6">
        <h1
          className="text-xl font-bold"
          style={{ color: 'var(--brand-text-primary)' }}
        >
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
