import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { DashboardClient } from '@/components/dashboard/DashboardClient'
import type { AuditLog } from '@/lib/types/database'

export const metadata = { title: 'Dashboard — ProStaff' }

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: recruiterRaw } = await supabase
    .from('recruiters')
    .select('agency_id')
    .eq('auth_user_id', user.id)
    .single()

  const agencyId = (recruiterRaw as { agency_id: string } | null)?.agency_id ?? ''

  const [
    { count: totalCandidates },
    { count: openJobs },
    { count: activeApplications },
    { count: placementsThisMonth },
    { count: pendingReview },
    { count: awaitingReply },
    { count: interviewsThisWeek },
    { count: docsExpiringSoon },
    { data: recentActivity },
  ] = await Promise.all([
    supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId),
    supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId).eq('status', 'open'),
    supabase.from('applications').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId)
      .not('status', 'in', '(placed,rejected_by_recruiter,rejected_by_client,withdrew,archived)'),
    supabase.from('applications').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId).eq('status', 'placed')
      .gte('created_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
    supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId).eq('parse_status', 'parsed').eq('current_status', 'new'),
    supabase.from('follow_ups').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId).eq('status', 'sent')
      .lte('sent_at', new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()),
    supabase.from('interviews').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId).eq('status', 'scheduled')
      .gte('scheduled_at', new Date().toISOString())
      .lte('scheduled_at', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()),
    supabase.from('documents').select('id', { count: 'exact', head: true }).eq('agency_id', agencyId)
      .gte('expiry_date', new Date().toISOString().split('T')[0])
      .lte('expiry_date', new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]),
    supabase.from('audit_log').select('*').eq('agency_id', agencyId).order('created_at', { ascending: false }).limit(20),
  ])

  const stats = {
    totalCandidates:    totalCandidates ?? 0,
    openJobs:           openJobs ?? 0,
    activeApplications: activeApplications ?? 0,
    placementsThisMonth: placementsThisMonth ?? 0,
    pendingReview:      pendingReview ?? 0,
    awaitingReply:      awaitingReply ?? 0,
    interviewsThisWeek: interviewsThisWeek ?? 0,
    docsExpiringSoon:   docsExpiringSoon ?? 0,
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Dashboard</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <DashboardClient
        agencyId={agencyId}
        initialStats={stats}
        initialActivity={(recentActivity ?? []) as AuditLog[]}
      />
    </div>
  )
}
