import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StatsCards } from '@/components/dashboard/StatsCards'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import type { AuditLog } from '@/lib/types/database'

export const metadata = { title: 'Dashboard — ProStaff' }

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: recruiter } = await supabase
    .from('recruiters')
    .select('agency_id')
    .eq('auth_user_id', user.id)
    .single()

  const agencyId = (recruiter as { agency_id: string } | null)?.agency_id ?? ''

  // Fetch all stats in parallel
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
    supabase
      .from('candidates')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId),

    supabase
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId)
      .eq('status', 'open'),

    supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId)
      .not('status', 'in', '(placed,rejected_by_recruiter,rejected_by_client,withdrew,archived)'),

    supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId)
      .eq('status', 'placed')
      .gte('created_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),

    supabase
      .from('candidates')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId)
      .eq('parse_status', 'parsed')
      .eq('current_status', 'new'),

    supabase
      .from('follow_ups')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId)
      .eq('status', 'sent')
      .lte('sent_at', new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()),

    supabase
      .from('interviews')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId)
      .eq('status', 'scheduled')
      .gte('scheduled_at', new Date().toISOString())
      .lte('scheduled_at', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()),

    supabase
      .from('documents')
      .select('id', { count: 'exact', head: true })
      .eq('agency_id', agencyId)
      .gte('expiry_date', new Date().toISOString().split('T')[0])
      .lte('expiry_date', new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]),

    supabase
      .from('audit_log')
      .select('*')
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const stats = {
    totalCandidates: totalCandidates ?? 0,
    openJobs: openJobs ?? 0,
    activeApplications: activeApplications ?? 0,
    placementsThisMonth: placementsThisMonth ?? 0,
    pendingReview: pendingReview ?? 0,
    awaitingReply: awaitingReply ?? 0,
    interviewsThisWeek: interviewsThisWeek ?? 0,
    docsExpiringSoon: docsExpiringSoon ?? 0,
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>
          Dashboard
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <StatsCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity entries={(recentActivity ?? []) as AuditLog[]} />

        {/* Quick actions placeholder */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--brand-text-muted)' }}>
            QUICK LINKS
          </h2>
          {[
            { label: 'Add new candidate', href: '/candidates' },
            { label: 'View open jobs', href: '/jobs' },
            { label: 'Review pipeline', href: '/pipeline' },
            { label: 'Check document tracker', href: '/documents' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="flex items-center justify-between p-4 rounded-lg border bg-white hover:shadow-sm transition-shadow"
              style={{ borderColor: 'var(--brand-border)' }}
            >
              <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                {link.label}
              </span>
              <span style={{ color: 'var(--brand-accent)' }}>→</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
