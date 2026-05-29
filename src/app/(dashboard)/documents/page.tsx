'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Search, Send, FileText, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { DocStatusIcon, getDocStatus } from '@/components/documents/DocumentChecklist'
import { ExpiryWarnings } from '@/components/documents/ExpiryWarnings'
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import { getExpiryStatus } from '@/hooks/use-documents'
import { createDynamicClient } from '@/lib/supabase/client'
import { formatDate, formatRelative } from '@/lib/utils/formatters'
import type { Document, DocumentType, Candidate, Job } from '@/lib/types/database'

interface CandidateDocRow {
  candidate: Pick<Candidate, 'id' | 'full_name' | 'primary_role'>
  jobs: Array<Pick<Job, 'id' | 'title'> & { documents_required: DocumentType[] }>
  documents: Document[]
}

type FilterStatus = 'all' | 'missing' | 'expiring' | 'expired'

export default function DocumentsPage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [rows, setRows] = useState<CandidateDocRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterJobId, setFilterJobId] = useState('')
  const [jobs, setJobs] = useState<Pick<Job, 'id' | 'title'>[]>([])
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)
  const [bulkSending, setBulkSending] = useState(false)

  const agencyId = recruiter?.agency_id ?? ''

  const fetchData = useCallback(async () => {
    if (!agencyId) return
    setLoading(true)
    const supabase = createDynamicClient()

    // Get all active applications with candidate + job data
    const { data: applications } = await supabase
      .from('applications')
      .select('candidate_id, job_id, candidate:candidates(id,full_name,primary_role), job:jobs(id,title,documents_required)')
      .eq('agency_id', agencyId)
      .not('status', 'in', '("rejected_by_recruiter","rejected_by_client","withdrew","archived","placed")')

    if (!applications) { setLoading(false); return }

    // Group by candidate
    const candidateMap = new Map<string, CandidateDocRow>()
    for (const app of applications) {
      const cand = app.candidate as unknown as Pick<Candidate, 'id' | 'full_name' | 'primary_role'> | null
      const job = app.job as unknown as (Pick<Job, 'id' | 'title'> & { documents_required: DocumentType[] }) | null
      if (!cand || !job) continue

      if (!candidateMap.has(cand.id)) {
        candidateMap.set(cand.id, { candidate: cand, jobs: [], documents: [] })
      }
      const row = candidateMap.get(cand.id)!
      if (!row.jobs.find((j) => j.id === job.id)) {
        row.jobs.push(job)
      }
    }

    // Fetch documents for all candidates
    const candidateIds = Array.from(candidateMap.keys())
    if (candidateIds.length > 0) {
      const { data: docs } = await supabase
        .from('documents')
        .select('*')
        .in('candidate_id', candidateIds)
        .eq('agency_id', agencyId)

      for (const doc of (docs ?? []) as Document[]) {
        const row = candidateMap.get(doc.candidate_id)
        if (row) row.documents.push(doc)
      }
    }

    setRows(Array.from(candidateMap.values()))

    // Get jobs for filter dropdown
    const jobMap = new Map<string, Pick<Job, 'id' | 'title'>>()
    for (const row of Array.from(candidateMap.values())) {
      for (const j of row.jobs) jobMap.set(j.id, { id: j.id, title: j.title })
    }
    setJobs(Array.from(jobMap.values()).sort((a, b) => a.title.localeCompare(b.title)))

    setLoading(false)
  }, [agencyId])

  useEffect(() => { fetchData() }, [fetchData])

  // Stats
  const total = rows.length
  const complete = rows.filter((r) => {
    const required = Array.from(new Set(r.jobs.flatMap((j) => j.documents_required)))
    return getDocStatus(required, r.documents) === 'complete'
  }).length
  const missing = rows.filter((r) => {
    const required = Array.from(new Set(r.jobs.flatMap((j) => j.documents_required)))
    const status = getDocStatus(required, r.documents)
    return status === 'missing' || status === 'partial'
  }).length
  const expiringCount = rows.reduce((acc, r) => {
    return acc + r.documents.filter((d) => {
      const s = getExpiryStatus(d.expiry_date)
      return s === 'expiring_soon' || s === 'expiring_warning'
    }).length
  }, 0)

  // Apply filters
  const filtered = rows.filter((r) => {
    if (search && !r.candidate.full_name.toLowerCase().includes(search.toLowerCase())) return false
    if (filterJobId && !r.jobs.find((j) => j.id === filterJobId)) return false

    const required = Array.from(new Set(r.jobs.flatMap((j) => j.documents_required)))
    const status = getDocStatus(required, r.documents)
    const hasExpired = r.documents.some((d) => getExpiryStatus(d.expiry_date) === 'expired')
    const hasExpiring = r.documents.some((d) => {
      const s = getExpiryStatus(d.expiry_date)
      return s === 'expiring_soon' || s === 'expiring_warning'
    })

    if (filterStatus === 'missing') return status === 'missing' || status === 'partial'
    if (filterStatus === 'expired') return hasExpired
    if (filterStatus === 'expiring') return hasExpiring
    return true
  })

  // Bulk: send doc request to candidates with missing docs
  const missingRows = rows.filter((r) => {
    const required = Array.from(new Set(r.jobs.flatMap((j) => j.documents_required)))
    const status = getDocStatus(required, r.documents)
    return status === 'missing' || status === 'partial'
  })

  async function handleBulkRequest() {
    if (!recruiter) return
    setBulkSending(true)
    const supabase = createDynamicClient()
    const now = new Date().toISOString()

    const inserts = missingRows.map((r) => ({
      agency_id:          agencyId,
      candidate_id:       r.candidate.id,
      channel:            'whatsapp',
      direction:          'outbound',
      message_body:       'Hi, we need some documents from you to proceed with your application. Please check your document requirements.',
      triggered_by:       recruiter.id,
      ai_drafted:         false,
      recruiter_approved: true,
      status:             'queued',
      created_at:         now,
    }))

    const { error } = await supabase.from('follow_ups').insert(inserts)
    if (error) {
      toast.error('Failed to send document requests')
    } else {
      toast.success(`Document request queued for ${missingRows.length} candidate${missingRows.length !== 1 ? 's' : ''}`)
    }
    setBulkSending(false)
    setBulkConfirmOpen(false)
  }

  if (recruiterLoading) return <PageSkeleton />

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Documents</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            Track document completeness across all active candidates
          </p>
        </div>
        {missingRows.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 h-8 text-xs"
            onClick={() => setBulkConfirmOpen(true)}
          >
            <Send size={12} />
            Request Missing Docs ({missingRows.length})
          </Button>
        )}
      </div>

      {/* Stats bar */}
      {!loading && (
        <div className="flex items-center gap-5 flex-wrap">
          <StatChip icon={FileText} label="Active candidates" value={String(total)} />
          <StatChip icon={CheckCircle2} label="Complete" value={String(complete)} color="text-green-600" />
          {missing > 0 && <StatChip icon={FileText} label="Missing docs" value={String(missing)} color="text-amber-600" />}
          {expiringCount > 0 && <StatChip icon={FileText} label="Expiring (30d)" value={String(expiringCount)} color="text-orange-500" />}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand-text-muted)' }} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidates…"
            className="h-8 pl-8 text-sm max-w-xs"
          />
        </div>
        <Select value={filterStatus} onValueChange={(v) => { if (v !== null) setFilterStatus(v as FilterStatus) }}>
          <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="missing">Missing documents</SelectItem>
            <SelectItem value="expiring">Expiring soon</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
        {jobs.length > 0 && (
          <Select value={filterJobId} onValueChange={(v) => { if (v !== null) setFilterJobId(v) }}>
            <SelectTrigger className="h-8 w-52 text-xs"><SelectValue placeholder="All jobs" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">All jobs</SelectItem>
              {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton />
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <FileText size={32} style={{ color: 'var(--brand-text-muted)' }} className="mb-3 opacity-30" />
          <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
            {rows.length === 0 ? 'No active candidates' : 'No matches for current filters'}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
            {rows.length === 0 ? 'Candidates with active applications will appear here.' : 'Try adjusting your filters.'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left" style={{ borderColor: 'var(--brand-border)', backgroundColor: 'var(--brand-bg)' }}>
                <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Candidate</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Jobs</th>
                <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Documents</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Last Upload</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Expiry</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const required = Array.from(new Set(row.jobs.flatMap((j) => j.documents_required)))
                const docStatus = getDocStatus(required, row.documents)
                const uploaded = row.documents.length
                const lastUpload = row.documents.sort((a, b) =>
                  new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime()
                )[0]

                return (
                  <tr
                    key={row.candidate.id}
                    className="border-b last:border-0 hover:bg-slate-50 transition-colors"
                    style={{ borderColor: 'var(--brand-border)' }}
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/candidates/${row.candidate.id}?tab=documents`}
                        className="font-medium hover:underline"
                        style={{ color: 'var(--brand-text-primary)' }}
                      >
                        {row.candidate.full_name}
                      </Link>
                      {row.candidate.primary_role && (
                        <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                          {row.candidate.primary_role}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="space-y-0.5">
                        {row.jobs.slice(0, 2).map((j) => (
                          <Link
                            key={j.id}
                            href={`/jobs/${j.id}`}
                            className="text-xs block hover:underline"
                            style={{ color: 'var(--brand-text-muted)' }}
                          >
                            {j.title}
                          </Link>
                        ))}
                        {row.jobs.length > 2 && (
                          <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                            +{row.jobs.length - 2} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <DocStatusIcon status={docStatus} />
                        <span className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>
                          {uploaded}/{required.length > 0 ? required.length : '—'}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                          {required.length > 0
                            ? docStatus === 'complete' ? 'complete'
                            : docStatus === 'missing' ? 'all missing'
                            : `${required.length - uploaded} missing`
                            : 'no requirements'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                        {lastUpload ? formatRelative(lastUpload.uploaded_at) : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <ExpiryWarnings documents={row.documents} compact />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Bulk request confirmation */}
      <AlertDialog open={bulkConfirmOpen} onOpenChange={(o) => { if (!o) setBulkConfirmOpen(false) }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Request missing documents?</AlertDialogTitle>
            <AlertDialogDescription>
              This will send a document request to {missingRows.length} candidate{missingRows.length !== 1 ? 's' : ''} with missing or incomplete documents. Messages will be queued for delivery via n8n.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkRequest} disabled={bulkSending}>
              {bulkSending ? 'Sending…' : `Send to ${missingRows.length}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function StatChip({ icon: Icon, label, value, color = '' }: { icon: React.ElementType; label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon size={13} className={color || ''} style={!color ? { color: 'var(--brand-text-muted)' } : {}} />
      <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{label}:</span>
      <span className={`text-xs font-semibold ${color}`} style={!color ? { color: 'var(--brand-text-primary)' } : {}}>
        {value}
      </span>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between">
        <div className="space-y-2"><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-56" /></div>
      </div>
      <TableSkeleton />
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b last:border-0 flex items-center gap-4" style={{ borderColor: 'var(--brand-border)' }}>
          <div className="flex-1 space-y-1.5"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-24" /></div>
          <Skeleton className="h-4 w-24 hidden md:block" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-3 w-16 hidden lg:block" />
        </div>
      ))}
    </div>
  )
}
