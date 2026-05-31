'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_COLORS } from '@/lib/utils/constants'
import { truncate } from '@/lib/utils/formatters'
import type { ApplicationStatus, Candidate } from '@/lib/types/database'

export interface ApplicationRow {
  id: string
  status: ApplicationStatus
  candidate: Candidate
}

interface Props {
  rows: ApplicationRow[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
}

export function CandidateSelector({ rows, selectedIds, onChange }: Props) {
  function toggle(candidateId: string) {
    onChange(
      selectedIds.includes(candidateId)
        ? selectedIds.filter((x) => x !== candidateId)
        : [...selectedIds, candidateId],
    )
  }

  function selectAll() {
    onChange(rows.map((r) => r.candidate.id))
  }

  function deselectAll() {
    onChange([])
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border py-10 text-center" style={{ borderColor: 'var(--brand-border)' }}>
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--brand-text-primary)' }}>
          No shortlisted candidates
        </p>
        <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
          Move candidates to Shortlisted or higher in the pipeline first.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
          {selectedIds.length} of {rows.length} candidate{rows.length !== 1 ? 's' : ''} selected
        </p>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={selectAll}>
            Select All
          </Button>
          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={deselectAll}>
            Clear
          </Button>
        </div>
      </div>

      <div
        className="divide-y rounded-lg border overflow-hidden"
        style={{ borderColor: 'var(--brand-border)' }}
      >
        {rows.map(({ id: appId, status, candidate }) => {
          const checked = selectedIds.includes(candidate.id)
          return (
            <div
              key={appId}
              onClick={() => toggle(candidate.id)}
              className="flex items-start gap-3 p-3 cursor-pointer transition-colors hover:bg-slate-50"
              style={checked ? { background: 'rgba(13,148,136,0.06)' } : undefined}
            >
              <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                <Checkbox checked={checked} onCheckedChange={() => toggle(candidate.id)} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="font-medium text-sm"
                    style={{ color: 'var(--brand-text-primary)' }}
                  >
                    {candidate.full_name}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${APPLICATION_STATUS_COLORS[status]}`}
                  >
                    {APPLICATION_STATUS_LABELS[status]}
                  </span>
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                  {candidate.primary_role ?? 'Role not specified'}
                  {candidate.years_experience != null
                    ? ` · ${candidate.years_experience}y exp`
                    : ''}
                  {candidate.current_city ? ` · ${candidate.current_city}` : ''}
                </p>
                {candidate.ai_summary && (
                  <p
                    className="text-xs mt-1 italic line-clamp-1"
                    style={{ color: 'var(--brand-text-muted)' }}
                  >
                    {truncate(candidate.ai_summary, 110)}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
