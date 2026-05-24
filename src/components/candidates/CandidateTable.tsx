'use client'

import Link from 'next/link'
import { MoreHorizontal, MapPin, Briefcase, Calendar } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { StatusBadge } from './StatusBadge'
import { ParseStatusBadge } from './ParseStatusBadge'
import { formatRelative } from '@/lib/utils/formatters'
import type { Candidate } from '@/lib/types/database'

const SOURCE_LABELS: Record<string, string> = {
  whatsapp:      'WhatsApp',
  email:         'Email',
  job_board:     'Job Board',
  referral:      'Referral',
  walk_in:       'Walk-in',
  manual_upload: 'Manual',
  website_form:  'Website',
}

interface Props {
  candidates: Candidate[]
  onDelete?: (id: string) => void
}

export function CandidateTable({ candidates, onDelete }: Props) {
  if (candidates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium" style={{ color: 'var(--brand-text-primary)' }}>No candidates found</p>
        <p className="text-sm mt-1" style={{ color: 'var(--brand-text-muted)' }}>
          Try adjusting your filters or add a new candidate.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--brand-border)' }}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left" style={{ borderColor: 'var(--brand-border)', backgroundColor: 'var(--brand-bg)' }}>
            <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Candidate</th>
            <th className="px-4 py-3 font-medium hidden md:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Role / Location</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Source</th>
            <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Status</th>
            <th className="px-4 py-3 font-medium hidden sm:table-cell" style={{ color: 'var(--brand-text-muted)' }}>CV</th>
            <th className="px-4 py-3 font-medium hidden xl:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Added</th>
            <th className="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          {candidates.map((c, i) => (
            <tr
              key={c.id}
              className="border-b last:border-0 hover:bg-slate-50 transition-colors"
              style={{ borderColor: 'var(--brand-border)' }}
            >
              {/* Name + email */}
              <td className="px-4 py-3">
                <Link href={`/candidates/${c.id}`} className="group">
                  <p className="font-medium group-hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                    {c.full_name}
                  </p>
                  {c.email && (
                    <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>{c.email}</p>
                  )}
                </Link>
              </td>

              {/* Role + location */}
              <td className="px-4 py-3 hidden md:table-cell">
                {c.primary_role && (
                  <div className="flex items-center gap-1.5">
                    <Briefcase size={12} style={{ color: 'var(--brand-text-muted)' }} />
                    <span style={{ color: 'var(--brand-text-primary)' }}>{c.primary_role}</span>
                  </div>
                )}
                {(c.current_city || c.current_country) && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <MapPin size={12} style={{ color: 'var(--brand-text-muted)' }} />
                    <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                      {[c.current_city, c.current_country].filter(Boolean).join(', ')}
                    </span>
                  </div>
                )}
                {c.years_experience != null && (
                  <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                    {c.years_experience}yr exp
                  </p>
                )}
              </td>

              {/* Source */}
              <td className="px-4 py-3 hidden lg:table-cell">
                <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                  {SOURCE_LABELS[c.source ?? ''] ?? c.source ?? '—'}
                </span>
              </td>

              {/* Status */}
              <td className="px-4 py-3">
                <StatusBadge status={c.current_status} />
              </td>

              {/* Parse status */}
              <td className="px-4 py-3 hidden sm:table-cell">
                <ParseStatusBadge status={c.parse_status} />
              </td>

              {/* Added */}
              <td className="px-4 py-3 hidden xl:table-cell">
                <div className="flex items-center gap-1.5">
                  <Calendar size={12} style={{ color: 'var(--brand-text-muted)' }} />
                  <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                    {formatRelative(c.created_at)}
                  </span>
                </div>
              </td>

              {/* Actions */}
              <td className="px-4 py-3">
                <DropdownMenu>
                  <DropdownMenuTrigger className="p-1 rounded hover:bg-slate-100 transition-colors outline-none cursor-pointer">
                    <MoreHorizontal size={16} style={{ color: 'var(--brand-text-muted)' }} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Link href={`/candidates/${c.id}`} className="w-full">View profile</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Link href={`/candidates/${c.id}?tab=documents`} className="w-full">Documents</Link>
                    </DropdownMenuItem>
                    {onDelete && (
                      <DropdownMenuItem variant="destructive" onClick={() => onDelete(c.id)}>
                        Delete
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
