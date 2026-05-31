'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { JobTable } from '@/components/jobs/JobTable'
import { JobFilters } from '@/components/jobs/JobFilters'
import { CreateJobModal } from '@/components/jobs/CreateJobModal'
import { useJobs, DEFAULT_JOB_FILTERS } from '@/hooks/use-jobs'
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import type { JobFilters as Filters } from '@/hooks/use-jobs'

export default function JobsPage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [filters, setFilters] = useState<Filters>(DEFAULT_JOB_FILTERS)
  const [page, setPage] = useState(0)

  const agencyId = recruiter?.agency_id ?? ''
  const { jobs, total, loading, refetch, pageSize } = useJobs(agencyId, filters, page)

  const totalPages = Math.ceil(total / pageSize)
  const start = page * pageSize + 1
  const end = Math.min((page + 1) * pageSize, total)

  function handleFiltersChange(next: Filters) {
    setFilters(next)
    setPage(0)
  }

  if (recruiterLoading) return <PageSkeleton />

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Jobs</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            {total > 0 ? `${total} job${total !== 1 ? 's' : ''} in system` : 'No jobs yet'}
          </p>
        </div>
        {recruiter && (
          <CreateJobModal
            agencyId={agencyId}
            recruiterId={recruiter.id}
            onCreated={refetch}
          />
        )}
      </div>

      {/* Filters */}
      <JobFilters filters={filters} onChange={handleFiltersChange} />

      {/* Table */}
      {loading ? <TableSkeleton /> : <JobTable jobs={jobs} />}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
            Showing {start}–{end} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 0} className="h-8 px-2">
              <ChevronLeft size={14} />
            </Button>
            <span className="text-sm px-1" style={{ color: 'var(--brand-text-primary)' }}>
              {page + 1} / {totalPages}
            </span>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages - 1} className="h-8 px-2">
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center justify-between">
        <div className="space-y-2"><Skeleton className="h-6 w-24" /><Skeleton className="h-4 w-40" /></div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-8 flex-1 max-w-xs" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-36" />
      </div>
      <TableSkeleton />
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
      <div className="px-4 py-3 border-b" style={{ backgroundColor: 'var(--brand-bg)', borderColor: 'var(--brand-border)' }}>
        <Skeleton className="h-4 w-full max-w-sm" />
      </div>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="px-4 py-4 border-b last:border-0 flex items-center gap-4" style={{ borderColor: 'var(--brand-border)' }}>
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-32 hidden md:block" />
          <Skeleton className="h-5 w-16 rounded-full ml-auto" />
          <Skeleton className="h-5 w-16 rounded-full hidden sm:block" />
        </div>
      ))}
    </div>
  )
}
