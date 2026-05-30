'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Bot,
  User,
  Cpu,
  Filter,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { createDynamicClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils/formatters'
import type { AuditLog, Recruiter } from '@/lib/types/database'

const PAGE_SIZE = 50

const ACTION_LABELS: Record<string, string> = {
  candidate_created:   'Candidate Created',
  cv_parsed:           'CV Parsed',
  summary_generated:   'Summary Generated',
  status_changed:      'Status Changed',
  message_drafted:     'Message Drafted',
  message_sent:        'Message Sent',
  message_queued:      'Message Queued',
  follow_up_sent:      'Follow-up Sent',
  document_uploaded:   'Document Uploaded',
  document_verified:   'Document Verified',
  document_rejected:   'Document Rejected',
  interview_scheduled: 'Interview Scheduled',
  interview_completed: 'Interview Completed',
  report_generated:    'Report Generated',
  job_created:         'Job Created',
  client_created:      'Client Created',
  match_generated:     'Match Analysis Run',
}

const ENTITY_LINKS: Record<string, (id: string) => string> = {
  candidate:   (id) => `/candidates/${id}`,
  job:         (id) => `/jobs/${id}`,
  client:      (id) => `/clients/${id}`,
  application: ()   => `/pipeline`,
  document:    ()   => `/documents`,
  follow_up:   ()   => `/messages`,
  interview:   ()   => `/interviews`,
}

function getActorDisplay(
  row: AuditLog,
  recruiterMap: Map<string, string>,
): { label: string; Icon: React.ElementType; color: string } {
  if (row.actor_type === 'ai') {
    return { label: 'AI (OpenAI)', Icon: Bot, color: 'var(--brand-accent)' }
  }
  if (row.actor_type === 'system') {
    return { label: 'System', Icon: Cpu, color: 'var(--brand-text-muted)' }
  }
  if (row.actor_type === 'recruiter' && row.actor_id) {
    const name = recruiterMap.get(row.actor_id) ?? 'Recruiter'
    return { label: name, Icon: User, color: 'var(--brand-info)' }
  }
  return { label: row.actor_type, Icon: User, color: 'var(--brand-text-muted)' }
}

function getActionLabel(action: string): string {
  return (
    ACTION_LABELS[action] ??
    action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

function formatDetailsPreview(details: Record<string, unknown>): string {
  const entries = Object.entries(details)
  if (entries.length === 0) return '—'
  return entries
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${String(v ?? '')}`)
    .join(' · ')
}

function getDateRangeFilter(range: string): { gte?: string } {
  const now = new Date()
  if (range === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return { gte: start.toISOString() }
  }
  if (range === 'week') {
    const day = now.getDay()
    const diff = now.getDate() - day + (day === 0 ? -6 : 1)
    const start = new Date(now.getFullYear(), now.getMonth(), diff)
    return { gte: start.toISOString() }
  }
  if (range === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return { gte: start.toISOString() }
  }
  return {}
}

function exportCSV(rows: AuditLog[], recruiterMap: Map<string, string>) {
  const headers = ['Timestamp', 'Actor Type', 'Actor', 'Action', 'Entity Type', 'Entity ID', 'Details']
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [
    headers.map(esc).join(','),
    ...rows.map((r) => {
      const actor =
        r.actor_type === 'ai' ? 'AI (OpenAI)'
        : r.actor_type === 'system' ? 'System'
        : r.actor_id ? (recruiterMap.get(r.actor_id) ?? r.actor_id)
        : '—'
      return [
        r.created_at, r.actor_type, actor,
        getActionLabel(r.action), r.entity_type, r.entity_id,
        JSON.stringify(r.details).replace(/,/g, ';'),
      ].map(esc).join(',')
    }),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `audit_log_${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function AuditPage() {
  const [agencyId, setAgencyId]     = useState('')
  const [rows, setRows]             = useState<AuditLog[]>([])
  const [total, setTotal]           = useState(0)
  const [loading, setLoading]       = useState(true)
  const [page, setPage]             = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [recruiters, setRecruiters] = useState<Recruiter[]>([])
  const recruiterMap = useRef<Map<string, string>>(new Map())

  // Filters
  const [actorTypeFilter, setActorTypeFilter] = useState('')
  const [actionFilter, setActionFilter]       = useState('')
  const [entityTypeFilter, setEntityTypeFilter] = useState('')
  const [dateRange, setDateRange]             = useState('today')
  const [recruiterFilter, setRecruiterFilter] = useState('')
  const [search, setSearch]                   = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [todayStats, setTodayStats] = useState({ total: 0, ai: 0, statusChanges: 0, topRecruiter: '—' })

  // Init: resolve agencyId + load recruiters
  useEffect(() => {
    const supabase = createDynamicClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      supabase
        .from('recruiters')
        .select('id,agency_id')
        .eq('auth_user_id', user.id)
        .single()
        .then(({ data: rec }) => {
          if (!rec) return
          const aid = rec.agency_id
          setAgencyId(aid)
          supabase
            .from('recruiters')
            .select('id,full_name,email,role,is_active')
            .eq('agency_id', aid)
            .then(({ data: recs }) => {
              if (!recs) return
              setRecruiters(recs as Recruiter[])
              const map = new Map<string, string>()
              for (const r of recs as Recruiter[]) map.set(r.id, r.full_name)
              recruiterMap.current = map
            })
        })
    })
  }, [])

  // Debounce search
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => setDebouncedSearch(search), 350)
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current) }
  }, [search])

  // Load today's stats
  useEffect(() => {
    if (!agencyId) return
    const supabase = createDynamicClient()
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
    supabase
      .from('audit_log')
      .select('actor_type,action,actor_id')
      .eq('agency_id', agencyId)
      .gte('created_at', todayStart.toISOString())
      .then(({ data }) => {
        if (!data) return
        const aiCount = data.filter((r) => r.actor_type === 'ai').length
        const statusCount = data.filter((r) => r.action === 'status_changed').length
        const freq = new Map<string, number>()
        for (const r of data) {
          if (r.actor_type === 'recruiter' && r.actor_id)
            freq.set(r.actor_id, (freq.get(r.actor_id) ?? 0) + 1)
        }
        let topId = '', topCount = 0
        for (const [id, cnt] of Array.from(freq.entries())) {
          if (cnt > topCount) { topCount = cnt; topId = id }
        }
        const topName = topId ? (recruiterMap.current.get(topId) ?? '—') : '—'
        setTodayStats({ total: data.length, ai: aiCount, statusChanges: statusCount, topRecruiter: topName })
      })
  }, [agencyId])

  const loadRows = useCallback(async () => {
    if (!agencyId) return
    setLoading(true)
    const supabase = createDynamicClient()
    const dateFilter = getDateRangeFilter(dateRange)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabase
      .from('audit_log')
      .select('*', { count: 'exact' })
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

    if (actorTypeFilter)  q = q.eq('actor_type', actorTypeFilter)
    if (actionFilter)     q = q.eq('action', actionFilter)
    if (entityTypeFilter) q = q.eq('entity_type', entityTypeFilter)
    if (recruiterFilter)  q = q.eq('actor_id', recruiterFilter)
    if (dateFilter.gte)   q = q.gte('created_at', dateFilter.gte)
    if (debouncedSearch)  q = q.ilike('entity_id', `%${debouncedSearch}%`)

    const { data, count } = await q
    setRows((data ?? []) as AuditLog[])
    setTotal(count ?? 0)
    setLoading(false)
  }, [agencyId, page, actorTypeFilter, actionFilter, entityTypeFilter, dateRange, recruiterFilter, debouncedSearch])

  useEffect(() => { loadRows() }, [loadRows])

  // Reset page when non-page filters change
  useEffect(() => { setPage(0) },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [actorTypeFilter, actionFilter, entityTypeFilter, dateRange, recruiterFilter, debouncedSearch])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>
            Audit Log
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            Complete compliance record of every action in the system.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => exportCSV(rows, recruiterMap.current)}
          disabled={rows.length === 0}
        >
          <Download size={14} />
          Export CSV
        </Button>
      </div>

      {/* Today stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Today's Actions", value: todayStats.total },
          { label: 'AI Actions Today', value: todayStats.ai },
          { label: 'Status Changes', value: todayStats.statusChanges },
          { label: 'Most Active Today', value: todayStats.topRecruiter },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border bg-white p-3" style={{ borderColor: 'var(--brand-border)' }}>
            <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{s.label}</p>
            <p className="text-lg font-bold truncate mt-0.5" style={{ color: 'var(--brand-text-primary)' }}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl border bg-white p-4" style={{ borderColor: 'var(--brand-border)' }}>
        <div className="flex items-center gap-2 mb-3">
          <Filter size={14} style={{ color: 'var(--brand-text-muted)' }} />
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--brand-text-muted)' }}>Filters</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand-text-muted)' }} />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search entity ID…" className="pl-8 h-8 text-xs w-44" />
          </div>

          <Select value={dateRange} onValueChange={(v) => { if (v) setDateRange(v) }}>
            <SelectTrigger size="sm" className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>

          <Select value={actorTypeFilter || 'all'} onValueChange={(v) => setActorTypeFilter(v === 'all' ? '' : (v ?? ''))}>
            <SelectTrigger size="sm" className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actors</SelectItem>
              <SelectItem value="recruiter">Recruiter</SelectItem>
              <SelectItem value="ai">AI</SelectItem>
              <SelectItem value="system">System</SelectItem>
            </SelectContent>
          </Select>

          <Select value={actionFilter || 'all'} onValueChange={(v) => setActionFilter(v === 'all' ? '' : (v ?? ''))}>
            <SelectTrigger size="sm" className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="status_changed">Status Changed</SelectItem>
              <SelectItem value="candidate_created">Candidate Created</SelectItem>
              <SelectItem value="cv_parsed">CV Parsed</SelectItem>
              <SelectItem value="summary_generated">Summary Generated</SelectItem>
              <SelectItem value="document_uploaded">Document Uploaded</SelectItem>
              <SelectItem value="document_verified">Document Verified</SelectItem>
              <SelectItem value="document_rejected">Document Rejected</SelectItem>
              <SelectItem value="interview_scheduled">Interview Scheduled</SelectItem>
              <SelectItem value="interview_completed">Interview Completed</SelectItem>
              <SelectItem value="report_generated">Report Generated</SelectItem>
              <SelectItem value="message_drafted">Message Drafted</SelectItem>
              <SelectItem value="message_queued">Message Queued</SelectItem>
              <SelectItem value="job_created">Job Created</SelectItem>
              <SelectItem value="client_created">Client Created</SelectItem>
            </SelectContent>
          </Select>

          <Select value={entityTypeFilter || 'all'} onValueChange={(v) => setEntityTypeFilter(v === 'all' ? '' : (v ?? ''))}>
            <SelectTrigger size="sm" className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Entities</SelectItem>
              <SelectItem value="candidate">Candidate</SelectItem>
              <SelectItem value="application">Application</SelectItem>
              <SelectItem value="document">Document</SelectItem>
              <SelectItem value="follow_up">Follow-up</SelectItem>
              <SelectItem value="interview">Interview</SelectItem>
              <SelectItem value="job">Job</SelectItem>
              <SelectItem value="client">Client</SelectItem>
            </SelectContent>
          </Select>

          {recruiters.length > 1 && (
            <Select value={recruiterFilter || 'all'} onValueChange={(v) => setRecruiterFilter(v === 'all' ? '' : (v ?? ''))}>
              <SelectTrigger size="sm" className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Recruiters</SelectItem>
                {recruiters.map((r) => (
                  <SelectItem key={r.id} value={r.id}>{r.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {(actorTypeFilter || actionFilter || entityTypeFilter || recruiterFilter || search) && (
            <Button variant="ghost" size="sm" className="h-8 text-xs"
              onClick={() => { setActorTypeFilter(''); setActionFilter(''); setEntityTypeFilter(''); setRecruiterFilter(''); setSearch('') }}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Log table */}
      <div className="rounded-xl border overflow-hidden bg-white" style={{ borderColor: 'var(--brand-border)' }}>
        <div
          className="hidden sm:grid gap-4 px-4 py-2.5 border-b text-xs font-semibold uppercase tracking-wide"
          style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-text-muted)', gridTemplateColumns: '155px 120px 155px 110px 1fr 28px' }}
        >
          <span>Timestamp</span><span>Actor</span><span>Action</span><span>Entity</span><span>Details</span><span />
        </div>

        {loading ? (
          <div className="divide-y" style={{ borderColor: 'var(--brand-border)' }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3.5">
                <Skeleton className="h-3.5 w-28" /><Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-3.5 w-24" /><Skeleton className="h-3.5 w-16" />
                <Skeleton className="h-3.5 flex-1" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--brand-text-primary)' }}>No log entries found</p>
            <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>Try adjusting the filters or date range.</p>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--brand-border)' }}>
            {rows.map((row) => {
              const { label: actorLabel, Icon: ActorIcon, color: actorColor } = getActorDisplay(row, recruiterMap.current)
              const entityLink = ENTITY_LINKS[row.entity_type]?.(row.entity_id) ?? null
              const expanded = expandedId === row.id

              return (
                <div key={row.id}>
                  <div
                    className="hidden sm:grid gap-4 px-4 py-3 hover:bg-slate-50 transition-colors"
                    style={{ gridTemplateColumns: '155px 120px 155px 110px 1fr 28px' }}
                  >
                    <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--brand-text-muted)' }}>
                      {formatDateTime(row.created_at)}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs min-w-0">
                      <ActorIcon size={12} style={{ color: actorColor, flexShrink: 0 }} />
                      <span className="truncate" style={{ color: 'var(--brand-text-primary)' }}>{actorLabel}</span>
                    </span>
                    <span className="text-xs" style={{ color: 'var(--brand-text-primary)' }}>{getActionLabel(row.action)}</span>
                    <span className="text-xs min-w-0">
                      {entityLink ? (
                        <Link href={entityLink} className="hover:underline capitalize" style={{ color: 'var(--brand-accent)' }}>
                          {row.entity_type.replace(/_/g, ' ')}
                        </Link>
                      ) : (
                        <span className="capitalize" style={{ color: 'var(--brand-text-muted)' }}>
                          {row.entity_type.replace(/_/g, ' ')}
                        </span>
                      )}
                    </span>
                    <span className="text-xs truncate" style={{ color: 'var(--brand-text-muted)' }}>
                      {formatDetailsPreview(row.details)}
                    </span>
                    <button
                      onClick={() => setExpandedId(expanded ? null : row.id)}
                      className="flex items-center justify-center rounded hover:bg-slate-200 transition-colors w-6 h-6"
                    >
                      <ChevronDown size={13} style={{ color: 'var(--brand-text-muted)', transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }} />
                    </button>
                  </div>

                  {/* Mobile row */}
                  <div
                    className="sm:hidden px-4 py-3 space-y-1 hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => setExpandedId(expanded ? null : row.id)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium" style={{ color: 'var(--brand-text-primary)' }}>{getActionLabel(row.action)}</span>
                      <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{formatDateTime(row.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                      <ActorIcon size={11} style={{ color: actorColor }} />
                      <span>{actorLabel} · {row.entity_type}</span>
                    </div>
                  </div>

                  {/* Expanded details */}
                  {expanded && (
                    <div className="px-4 pb-4 pt-2 border-t" style={{ borderColor: 'var(--brand-border)', background: 'rgba(248,249,252,0.9)' }}>
                      <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--brand-text-muted)' }}>Details</p>
                      {Object.keys(row.details).length === 0 ? (
                        <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>No additional details</p>
                      ) : (
                        <div className="space-y-1.5">
                          {Object.entries(row.details).map(([k, v]) => (
                            <div key={k} className="flex gap-3 text-xs">
                              <span className="font-mono font-medium w-32 shrink-0" style={{ color: 'var(--brand-text-muted)' }}>{k}</span>
                              <span style={{ color: 'var(--brand-text-primary)' }}>
                                {typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      <p className="text-xs mt-3 font-mono" style={{ color: 'var(--brand-text-muted)' }}>
                        Log ID: {row.id.slice(0, 8)}… · Entity: {row.entity_id.slice(0, 8)}…
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm">
          <span style={{ color: 'var(--brand-text-muted)' }}>
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total.toLocaleString()} entries
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-1" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft size={14} /> Previous
            </Button>
            <Button variant="outline" size="sm" className="gap-1" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
