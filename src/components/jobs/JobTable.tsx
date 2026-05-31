'use client'

import Link from 'next/link'
import { MapPin, Calendar, Users, MoreHorizontal } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { JobStatusBadge, JobPriorityBadge } from './JobBadges'
import { formatDate } from '@/lib/utils/formatters'
import type { Job } from '@/lib/types/database'

const CONTRACT_LABELS: Record<string, string> = {
  permanent:  'Permanent',
  contract:   'Contract',
  temporary:  'Temporary',
  part_time:  'Part-time',
}

interface Props {
  jobs: Job[]
}

export function JobTable({ jobs }: Props) {
  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium" style={{ color: 'var(--brand-text-primary)' }}>No jobs found</p>
        <p className="text-sm mt-1" style={{ color: 'var(--brand-text-muted)' }}>
          Try adjusting your filters or create a new job.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--brand-border)' }}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left" style={{ borderColor: 'var(--brand-border)', backgroundColor: 'var(--brand-bg)' }}>
            <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Job Title</th>
            <th className="px-4 py-3 font-medium hidden md:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Client</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Location</th>
            <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Status</th>
            <th className="px-4 py-3 font-medium hidden sm:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Priority</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Type</th>
            <th className="px-4 py-3 font-medium hidden xl:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Vacancies</th>
            <th className="px-4 py-3 font-medium hidden xl:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Deadline</th>
            <th className="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => {
            const client = job.client as { id: string; company_name: string } | undefined
            return (
              <tr
                key={job.id}
                className="border-b last:border-0 hover:bg-slate-50 transition-colors"
                style={{ borderColor: 'var(--brand-border)' }}
              >
                {/* Title */}
                <td className="px-4 py-3">
                  <Link href={`/jobs/${job.id}`} className="group">
                    <p className="font-medium group-hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                      {job.title}
                    </p>
                    {job.role_category && (
                      <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>{job.role_category}</p>
                    )}
                  </Link>
                </td>

                {/* Client */}
                <td className="px-4 py-3 hidden md:table-cell">
                  <span className="text-sm" style={{ color: client ? 'var(--brand-text-primary)' : 'var(--brand-text-muted)' }}>
                    {client?.company_name ?? '—'}
                  </span>
                </td>

                {/* Location */}
                <td className="px-4 py-3 hidden lg:table-cell">
                  {(job.location_city || job.location_country) ? (
                    <div className="flex items-center gap-1.5">
                      <MapPin size={12} style={{ color: 'var(--brand-text-muted)' }} />
                      <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                        {[job.location_city, job.location_country].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--brand-text-muted)' }}>—</span>
                  )}
                </td>

                {/* Status */}
                <td className="px-4 py-3">
                  <JobStatusBadge status={job.status} />
                </td>

                {/* Priority */}
                <td className="px-4 py-3 hidden sm:table-cell">
                  <JobPriorityBadge priority={job.priority} />
                </td>

                {/* Contract type */}
                <td className="px-4 py-3 hidden lg:table-cell">
                  <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                    {CONTRACT_LABELS[job.contract_type] ?? job.contract_type}
                  </span>
                </td>

                {/* Vacancies */}
                <td className="px-4 py-3 hidden xl:table-cell">
                  <div className="flex items-center gap-1.5">
                    <Users size={12} style={{ color: 'var(--brand-text-muted)' }} />
                    <span className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>{job.vacancies}</span>
                  </div>
                </td>

                {/* Deadline */}
                <td className="px-4 py-3 hidden xl:table-cell">
                  {job.deadline_date ? (
                    <div className="flex items-center gap-1.5">
                      <Calendar size={12} style={{ color: 'var(--brand-text-muted)' }} />
                      <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                        {formatDate(job.deadline_date)}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--brand-text-muted)' }}>—</span>
                  )}
                </td>

                {/* Actions */}
                <td className="px-4 py-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger className="p-1 rounded hover:bg-slate-100 transition-colors outline-none cursor-pointer">
                      <MoreHorizontal size={16} style={{ color: 'var(--brand-text-muted)' }} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Link href={`/jobs/${job.id}`} className="w-full">View job</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Link href={`/jobs/${job.id}?tab=applications`} className="w-full">Applications</Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
