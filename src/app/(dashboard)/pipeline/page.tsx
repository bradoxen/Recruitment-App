'use client'

import { useState, useEffect, useCallback } from 'react'
import { Columns3, Users, Clock, AlertTriangle } from 'lucide-react'
import { differenceInDays } from 'date-fns'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { KanbanBoard } from '@/components/pipeline/KanbanBoard'
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import { createClient } from '@/lib/supabase/client'
import type { ApplicationWithCandidate } from '@/components/pipeline/KanbanCard'

type JobOption = {
  id: string
  title: string
  status: string
  client: { company_name: string } | null
}

const ARCHIVED_STATUSES = new Set(['rejected_by_recruiter', 'rejected_by_client', 'withdrew', 'archived'])

export default function PipelinePage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [jobs, setJobs] = useState<JobOption[]>([])
  const [selectedJobId, setSelectedJobId] = useState<string>('')
  const [applications, setApplications] = useState<ApplicationWithCandidate[]>([])
  const [loading, setLoading] = useState(false)
  const [jobsLoading, setJobsLoading] = useState(true)
  const [showArchived, setShowArchived] = useState(false)

  const agencyId = recruiter?.agency_id ?? ''

  // Fetch open / on_hold jobs for the selector
  useEffect(() => {
    if (!agencyId) return
    const supabase = createClient()
    supabase
      .from('jobs')
      .select('id, title, status, client:clients(company_name)')
      .eq('agency_id', agencyId)
      .in('status', ['open', 'on_hold'])
      .order('title')
      .then(({ data }) => {
        setJobs((data ?? []) as JobOption[])
        setJobsLoading(false)
      })
  }, [agencyId])

  // Fetch applications when job selection or agency changes
  const fetchApplications = useCallback(async () => {
    if (!agencyId || !selectedJobId) return
    setLoading(true)
    const supabase = createClient()

    let query = supabase
      .from('applications')
      .select('*, candidate:candidates(id,full_name,primary_role,source,ai_summary)')
      .eq('agency_id', agencyId)
      .order('status_changed_at', { ascending: false })

    if (selectedJobId !== 'all') {
      query = query.eq('job_id', selectedJobId)
    }

    const { data } = await query
    setApplications((data ?? []) as ApplicationWithCandidate[])
    setLoading(false)
  }, [agencyId, selectedJobId])

  useEffect(() => {
    fetchApplications()
  }, [fetchApplications])

  // Stats (over active apps only)
  const now = new Date()
  const activeApps = applications.filter((a) => !ARCHIVED_STATUSES.has(a.status))
  const avgDays =
    activeApps.length > 0
      ? Math.round(
          activeApps.reduce((sum, a) => sum + differenceInDays(now, new Date(a.created_at)), 0) /
            activeApps.length
        )
      : 0
  const stuckCount = activeApps.filter(
    (a) => differenceInDays(now, new Date(a.status_changed_at)) > 7
  ).length
  const advancedStatuses = new Set([
    'shortlisted', 'interview_scheduled', 'interviewed',
    'submitted_to_client', 'client_approved', 'offered', 'placed',
  ])
  const shortlistedCount = applications.filter((a) => advancedStatuses.has(a.status)).length
  const conversionRate =
    applications.length > 0 ? Math.round((shortlistedCount / applications.length) * 100) : null

  const selectedJob = jobs.find((j) => j.id === selectedJobId)

  if (recruiterLoading || jobsLoading) return <PageSkeleton />

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>
            Pipeline
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            Drag candidates between stages to update their status
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Show archived toggle */}
          <label
            className="flex items-center gap-2 text-sm cursor-pointer select-none"
            style={{ color: 'var(--brand-text-muted)' }}
          >
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border"
              style={{ accentColor: 'var(--brand-accent)' }}
            />
            Show archived
          </label>

          {/* Job selector */}
          <Select value={selectedJobId} onValueChange={(v) => { if (v !== null) setSelectedJobId(v) }}>
            <SelectTrigger className="w-72 h-9">
              <SelectValue placeholder="Select a job to view pipeline…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Jobs</SelectItem>
              {jobs.map((job) => (
                <SelectItem key={job.id} value={job.id}>
                  {job.title}
                  {job.client?.company_name ? ` — ${job.client.company_name}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats bar */}
      {applications.length > 0 && !loading && (
        <div className="flex items-center gap-5 flex-wrap">
          <StatChip icon={Users} label="Total" value={String(applications.length)} />
          <StatChip icon={Clock} label="Avg days" value={avgDays > 0 ? `${avgDays}d` : '—'} />
          {stuckCount > 0 && (
            <StatChip icon={AlertTriangle} label="Stuck >7d" value={String(stuckCount)} warning />
          )}
          {conversionRate !== null && conversionRate > 0 && (
            <StatChip
              icon={Columns3}
              label="Shortlisted+"
              value={`${conversionRate}%`}
            />
          )}
        </div>
      )}

      {/* Board area */}
      {!selectedJobId ? (
        <EmptyState
          icon={Columns3}
          message="Select a job to view the pipeline"
          sub="Choose a job from the dropdown above, or select 'All Jobs' to see the full pipeline."
        />
      ) : loading ? (
        <BoardSkeleton />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Users}
          message="No candidates in this pipeline"
          sub="Go to Candidates and use 'Find Matching Jobs' to add candidates to this job."
        />
      ) : (
        <KanbanBoard
          key={selectedJobId}
          applications={applications}
          recruiterId={recruiter?.id ?? ''}
          agencyId={agencyId}
          showArchived={showArchived}
          jobTitle={selectedJob?.title}
        />
      )}
    </div>
  )
}

function StatChip({
  icon: Icon,
  label,
  value,
  warning = false,
}: {
  icon: React.ElementType
  label: string
  value: string
  warning?: boolean
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon
        size={13}
        style={{ color: warning ? 'var(--brand-warning)' : 'var(--brand-text-muted)' }}
      />
      <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
        {label}:
      </span>
      <span
        className="text-xs font-semibold"
        style={{ color: warning ? 'var(--brand-warning)' : 'var(--brand-text-primary)' }}
      >
        {value}
      </span>
    </div>
  )
}

function EmptyState({
  icon: Icon,
  message,
  sub,
}: {
  icon: React.ElementType
  message: string
  sub: string
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <Icon size={40} style={{ color: 'var(--brand-text-muted)' }} className="mb-3 opacity-25" />
      <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
        {message}
      </p>
      <p className="text-xs mt-1 max-w-xs leading-relaxed" style={{ color: 'var(--brand-text-muted)' }}>
        {sub}
      </p>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-9 w-72" />
      </div>
      <BoardSkeleton />
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div className="flex gap-3 overflow-x-auto pb-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="w-60 flex-shrink-0">
          <Skeleton className="h-10 rounded-t-xl" />
          <div
            className="border border-t-0 rounded-b-xl p-2 space-y-2"
            style={{ borderColor: 'var(--brand-border)', minHeight: 180 }}
          >
            {Array.from({ length: 1 + (i % 3) }).map((_, j) => (
              <Skeleton key={j} className="h-20 rounded-lg" />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
