import { cn } from '@/lib/utils'
import type { JobStatus, JobPriority } from '@/lib/types/database'

const JOB_STATUS_CONFIG: Record<JobStatus, { label: string; className: string }> = {
  draft:     { label: 'Draft',     className: 'bg-slate-100 text-slate-600' },
  open:      { label: 'Open',      className: 'bg-green-100 text-green-700' },
  on_hold:   { label: 'On Hold',   className: 'bg-amber-100 text-amber-700' },
  filled:    { label: 'Filled',    className: 'bg-blue-100 text-blue-700' },
  cancelled: { label: 'Cancelled', className: 'bg-red-100 text-red-600' },
}

const JOB_PRIORITY_CONFIG: Record<JobPriority, { label: string; className: string }> = {
  low:    { label: 'Low',    className: 'bg-slate-100 text-slate-600' },
  medium: { label: 'Medium', className: 'bg-blue-100 text-blue-700' },
  high:   { label: 'High',   className: 'bg-orange-100 text-orange-700' },
  urgent: { label: 'Urgent', className: 'bg-red-100 text-red-700 font-semibold' },
}

export function JobStatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const cfg = JOB_STATUS_CONFIG[status] ?? { label: status, className: 'bg-slate-100 text-slate-600' }
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', cfg.className, className)}>
      {cfg.label}
    </span>
  )
}

export function JobPriorityBadge({ priority, className }: { priority: JobPriority; className?: string }) {
  const cfg = JOB_PRIORITY_CONFIG[priority] ?? { label: priority, className: 'bg-slate-100 text-slate-600' }
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', cfg.className, className)}>
      {cfg.label}
    </span>
  )
}
