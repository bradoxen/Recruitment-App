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
import type { CandidateFilters } from '@/hooks/use-candidates'
import { DEFAULT_FILTERS } from '@/hooks/use-candidates'

interface Props {
  filters: CandidateFilters
  onChange: (filters: CandidateFilters) => void
}

const PARSE_STATUS_OPTIONS = [
  { value: 'pending',      label: 'Pending' },
  { value: 'parsing',      label: 'Parsing' },
  { value: 'parsed',       label: 'Parsed' },
  { value: 'failed',       label: 'Failed' },
  { value: 'needs_review', label: 'Needs Review' },
]

const CURRENT_STATUS_OPTIONS = [
  { value: 'available',      label: 'Available' },
  { value: 'active',         label: 'Active' },
  { value: 'placed',         label: 'Placed' },
  { value: 'on_hold',        label: 'On Hold' },
  { value: 'inactive',       label: 'Inactive' },
  { value: 'do_not_contact', label: 'Do Not Contact' },
  { value: 'blacklisted',    label: 'Blacklisted' },
]

const SOURCE_OPTIONS = [
  { value: 'whatsapp',       label: 'WhatsApp' },
  { value: 'email',          label: 'Email' },
  { value: 'job_board',      label: 'Job Board' },
  { value: 'referral',       label: 'Referral' },
  { value: 'walk_in',        label: 'Walk-in' },
  { value: 'manual_upload',  label: 'Manual Upload' },
  { value: 'website_form',   label: 'Website Form' },
]

const SORT_OPTIONS = [
  { value: 'created_at|desc', label: 'Newest first' },
  { value: 'created_at|asc',  label: 'Oldest first' },
  { value: 'full_name|asc',   label: 'Name A–Z' },
  { value: 'full_name|desc',  label: 'Name Z–A' },
  { value: 'updated_at|desc', label: 'Recently updated' },
]

export function CandidateFilters({ filters, onChange }: Props) {
  const set = useCallback(
    (patch: Partial<CandidateFilters>) => onChange({ ...filters, ...patch }),
    [filters, onChange]
  )

  const isFiltered =
    filters.search ||
    filters.parseStatus ||
    filters.currentStatus ||
    filters.source ||
    filters.sortBy !== DEFAULT_FILTERS.sortBy ||
    filters.sortDir !== DEFAULT_FILTERS.sortDir

  const sortValue = `${filters.sortBy}|${filters.sortDir}`

  function handleSort(val: string | null) {
    if (!val) return
    const [sortBy, sortDir] = val.split('|') as [CandidateFilters['sortBy'], CandidateFilters['sortDir']]
    set({ sortBy, sortDir })
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search name, email, role…"
          value={filters.search}
          onChange={(e) => set({ search: e.target.value })}
          className="pl-8 h-8 text-sm"
        />
      </div>

      {/* Parse status */}
      <Select value={filters.parseStatus || 'all'} onValueChange={(v) => v && set({ parseStatus: v === 'all' ? '' : v as CandidateFilters['parseStatus'] })}>
        <SelectTrigger size="sm" className="w-36">
          <SelectValue placeholder="CV status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All CV statuses</SelectItem>
          {PARSE_STATUS_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Candidate status */}
      <Select value={filters.currentStatus || 'all'} onValueChange={(v) => v && set({ currentStatus: v === 'all' ? '' : v })}>
        <SelectTrigger size="sm" className="w-36">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All statuses</SelectItem>
          {CURRENT_STATUS_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Source */}
      <Select value={filters.source || 'all'} onValueChange={(v) => v && set({ source: v === 'all' ? '' : v })}>
        <SelectTrigger size="sm" className="w-32">
          <SelectValue placeholder="Source" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All sources</SelectItem>
          {SOURCE_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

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

      {/* Clear */}
      {isFiltered && (
        <Button variant="ghost" size="sm" onClick={() => onChange(DEFAULT_FILTERS)} className="h-8 px-2 gap-1 text-xs">
          <X size={12} />
          Clear
        </Button>
      )}
    </div>
  )
}
