'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { StatsCards } from './StatsCards'
import { RecentActivity } from './RecentActivity'
import type { AuditLog } from '@/lib/types/database'

interface Stats {
  totalCandidates: number
  openJobs: number
  activeApplications: number
  placementsThisMonth: number
  pendingReview: number
  awaitingReply: number
  interviewsThisWeek: number
  docsExpiringSoon: number
}

interface Props {
  agencyId: string
  initialStats: Stats
  initialActivity: AuditLog[]
}

export function DashboardClient({ agencyId, initialStats, initialActivity }: Props) {
  const [stats, setStats] = useState<Stats>(initialStats)
  const [activity, setActivity] = useState<AuditLog[]>(initialActivity)

  useEffect(() => {
    if (!agencyId) return
    const supabase = createClient()

    const channel = supabase
      .channel(`dashboard-realtime-${agencyId}`)
      // New candidate from n8n (or manual)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'candidates', filter: `agency_id=eq.${agencyId}` },
        (payload) => {
          setStats((prev) => ({ ...prev, totalCandidates: prev.totalCandidates + 1 }))
          toast.info('New candidate received', {
            description: 'A new candidate has been added to the system.',
          })
        },
      )
      // Application insert/update — refresh active count
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'applications', filter: `agency_id=eq.${agencyId}` },
        () => {
          setStats((prev) => ({ ...prev, activeApplications: prev.activeApplications + 1 }))
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'applications', filter: `agency_id=eq.${agencyId}` },
        (payload) => {
          const updated = payload.new as { status?: string }
          if (updated.status === 'placed') {
            setStats((prev) => ({ ...prev, placementsThisMonth: prev.placementsThisMonth + 1 }))
          }
        },
      )
      // New audit_log entry → prepend to activity feed
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_log', filter: `agency_id=eq.${agencyId}` },
        (payload) => {
          const entry = payload.new as AuditLog
          setActivity((prev) => [entry, ...prev].slice(0, 20))
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [agencyId])

  return (
    <>
      <StatsCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity entries={activity} />

        {/* Quick links */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--brand-text-muted)' }}>
            QUICK LINKS
          </h2>
          {[
            { label: 'Add new candidate', href: '/candidates' },
            { label: 'View open jobs', href: '/jobs' },
            { label: 'Review pipeline', href: '/pipeline' },
            { label: 'Check document tracker', href: '/documents' },
            { label: 'View audit log', href: '/audit' },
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
    </>
  )
}
