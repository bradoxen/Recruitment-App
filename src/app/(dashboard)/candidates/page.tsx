'use client'

import { useState } from 'react'
import { UserPlus, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CandidateFilters } from '@/components/candidates/CandidateFilters'
import { CandidateTable } from '@/components/candidates/CandidateTable'
import { AddCandidateModal } from '@/components/candidates/AddCandidateModal'
import { useCandidates, DEFAULT_FILTERS } from '@/hooks/use-candidates'
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import type { CandidateFilters as Filters } from '@/hooks/use-candidates'

export default function CandidatesPage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [page, setPage] = useState(0)

  const agencyId = recruiter?.agency_id ?? ''

  const { candidates, total, loading, refetch, pageSize } = useCandidates(agencyId, filters, page)

  const totalPages = Math.ceil(total / pageSize)
  const start = page * pageSize + 1
  const end = Math.min((page + 1) * pageSize, total)

  function handleFiltersChange(next: Filters) {
    setFilters(next)
    setPage(0)
  }

  if (recruiterLoading) {
    return <CandidatesPageSkeleton />
  }

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>
            Candidates
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            {total > 0 ? `${total} candidate${total !== 1 ? 's' : ''} in system` : 'No candidates yet'}
          </p>
        </div>

        {recruiter && (
          <AddCandidateModal
            agencyId={agencyId}
            recruiterId={recruiter.id}
            onCreated={refetch}
          >
            <Button className="gap-2">
              <UserPlus size={16} />
              Add Candidate
            </Button>
          </AddCandidateModal>
        )}
      </div>

      {/* Filters */}
      <CandidateFilters filters={filters} onChange={handleFiltersChange} />

      {/* Table */}
      {loading ? (
        <TableSkeleton />
      ) : (
        <CandidateTable candidates={candidates} />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
            Showing {start}–{end} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 0}
              className="h-8 px-2"
            >
              <ChevronLeft size={14} />
            </Button>
            <span className="text-sm px-1" style={{ color: 'var(--brand-text-primary)' }}>
              {page + 1} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= totalPages - 1}
              className="h-8 px-2"
            >
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function CandidatesPageSkeleton() {
  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-8 flex-1 max-w-xs" />
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-8 w-32" />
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
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-32 hidden md:block" />
          <Skeleton className="h-4 w-20 hidden lg:block" />
          <Skeleton className="h-5 w-20 rounded-full ml-auto" />
        </div>
      ))}
    </div>
  )
}
