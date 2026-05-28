'use client'

import { useCallback } from 'react'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import type { JobFilters } from '@/hooks/use-jobs'
import { DEFAULT_JOB_FILTERS } from '@/hooks/use-jobs'

interface Client { id: string; company_name: string }

interface Props {
  filters: JobFilters
  onChange: (f: JobFilters) => void
  clients?: Client[]
}

const STATUS_OPTIONS = [
  { value: 'draft',     label: 'Draft' },
  { value: 'open',      label: 'Open' },
  { value: 'on_hold',   label: 'On Hold' },
  { value: 'filled',    label: 'Filled' },
  { value: 'cancelled', label: 'Cancelled' },
]

const PRIORITY_OPTIONS = [
  { value: 'low',    label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high',   label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

const SORT_OPTIONS = [
  { value: 'created_at|desc',   label: 'Newest first' },
  { value: 'created_at|asc',    label: 'Oldest first' },
  { value: 'title|asc',         label: 'Title A–Z' },
  { value: 'deadline_date|asc', label: 'Deadline soon' },
]

export function JobFilters({ filters, onChange, clients = [] }: Props) {
  const set = useCallback(
    (patch: Partial<JobFilters>) => onChange({ ...filters, ...patch }),
    [filters, onChange]
  )

  const isFiltered =
    filters.search ||
    filters.status ||
    filters.priority ||
    filters.roleCategory ||
    filters.clientId ||
    filters.sortBy !== DEFAULT_JOB_FILTERS.sortBy ||
    filters.sortDir !== DEFAULT_JOB_FILTERS.sortDir

  const sortValue = `${filters.sortBy}|${filters.sortDir}`

  function handleSort(val: string | null) {
    if (!val) return
    const [sortBy, sortDir] = val.split('|') as [JobFilters['sortBy'], JobFilters['sortDir']]
    set({ sortBy, sortDir })
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search job title…"
          value={filters.search}
          onChange={(e) => set({ search: e.target.value })}
          className="pl-8 h-8 text-sm"
        />
      </div>

      {/* Status */}
      <Select value={filters.status || 'all'} onValueChange={(v) => v && set({ status: v === 'all' ? '' : v as JobFilters['status'] })}>
        <SelectTrigger size="sm" className="w-32">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All statuses</SelectItem>
          {STATUS_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Priority */}
      <Select value={filters.priority || 'all'} onValueChange={(v) => v && set({ priority: v === 'all' ? '' : v as JobFilters['priority'] })}>
        <SelectTrigger size="sm" className="w-32">
          <SelectValue placeholder="Priority" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All priorities</SelectItem>
          {PRIORITY_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Client filter (shown only if clients provided) */}
      {clients.length > 0 && (
        <Select value={filters.clientId || 'all'} onValueChange={(v) => v && set({ clientId: v === 'all' ? '' : v })}>
          <SelectTrigger size="sm" className="w-40">
            <SelectValue placeholder="Client" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.company_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Sort */}
      <Select value={sortValue} onValueChange={handleSort}>
        <SelectTrigger size="sm" className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {isFiltered && (
        <Button variant="ghost" size="sm" onClick={() => onChange(DEFAULT_JOB_FILTERS)} className="h-8 px-2 gap-1 text-xs">
          <X size={12} />
          Clear
        </Button>
      )}
    </div>
  )
}
