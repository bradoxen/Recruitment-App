import { cn } from '@/lib/utils'

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  available:       { label: 'Available',        className: 'bg-green-100 text-green-700' },
  active:          { label: 'Active',           className: 'bg-blue-100 text-blue-700' },
  placed:          { label: 'Placed',           className: 'bg-emerald-100 text-emerald-800' },
  do_not_contact:  { label: 'Do Not Contact',  className: 'bg-red-100 text-red-700' },
  blacklisted:     { label: 'Blacklisted',      className: 'bg-red-200 text-red-800' },
  inactive:        { label: 'Inactive',         className: 'bg-slate-100 text-slate-500' },
  on_hold:         { label: 'On Hold',          className: 'bg-amber-100 text-amber-700' },
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const config = STATUS_CONFIG[status] ?? { label: status, className: 'bg-slate-100 text-slate-600' }
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', config.className, className)}>
      {config.label}
    </span>
  )
}
