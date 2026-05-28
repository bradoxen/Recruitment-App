'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ClientTable } from '@/components/clients/ClientTable'
import { AddClientModal } from '@/components/clients/AddClientModal'
import { useClients, DEFAULT_CLIENT_FILTERS } from '@/hooks/use-clients'
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import type { ClientFilters } from '@/hooks/use-clients'

export default function ClientsPage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [filters, setFilters] = useState<ClientFilters>(DEFAULT_CLIENT_FILTERS)
  const [page, setPage] = useState(0)

  const agencyId = recruiter?.agency_id ?? ''
  const { clients, total, loading, refetch, pageSize } = useClients(agencyId, filters, page)

  const totalPages = Math.ceil(total / pageSize)
  const start = page * pageSize + 1
  const end = Math.min((page + 1) * pageSize, total)

  function handleSearch(value: string) {
    setFilters((f) => ({ ...f, search: value }))
    setPage(0)
  }

  if (recruiterLoading) return <PageSkeleton />

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Clients</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            {total > 0 ? `${total} client${total !== 1 ? 's' : ''} in system` : 'No clients yet'}
          </p>
        </div>
        {recruiter && (
          <AddClientModal
            agencyId={agencyId}
            recruiterId={recruiter.id}
            onCreated={refetch}
          />
        )}
      </div>

      {/* Search + Sort */}
      <div className="flex items-center gap-3">
        <Input
          placeholder="Search clients…"
          value={filters.search}
          onChange={(e) => handleSearch(e.target.value)}
          className="h-8 max-w-xs text-sm"
        />
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>Sort:</span>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() =>
              setFilters((f) => ({
                ...f,
                sortBy: 'company_name',
                sortDir: f.sortBy === 'company_name' && f.sortDir === 'asc' ? 'desc' : 'asc',
              }))
            }
          >
            Name {filters.sortBy === 'company_name' ? (filters.sortDir === 'asc' ? '↑' : '↓') : ''}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() =>
              setFilters((f) => ({
                ...f,
                sortBy: 'created_at',
                sortDir: f.sortBy === 'created_at' && f.sortDir === 'desc' ? 'asc' : 'desc',
              }))
            }
          >
            Newest {filters.sortBy === 'created_at' ? (filters.sortDir === 'desc' ? '↓' : '↑') : ''}
          </Button>
        </div>
      </div>

      {/* Table */}
      {loading ? <TableSkeleton /> : <ClientTable clients={clients} />}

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
        <Skeleton className="h-8 w-20 ml-auto" />
        <Skeleton className="h-8 w-20" />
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
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="px-4 py-4 border-b last:border-0 flex items-center gap-4" style={{ borderColor: 'var(--brand-border)' }}>
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-28 hidden md:block" />
          <Skeleton className="h-4 w-24 hidden lg:block" />
          <Skeleton className="h-4 w-40 hidden md:block ml-auto" />
        </div>
      ))}
    </div>
  )
}
