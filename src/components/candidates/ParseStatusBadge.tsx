import { cn } from '@/lib/utils'
import { PARSE_STATUS_COLORS, PARSE_STATUS_LABELS } from '@/lib/utils/constants'
import type { ParseStatus } from '@/lib/types/database'

export function ParseStatusBadge({ status, className }: { status: ParseStatus; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', PARSE_STATUS_COLORS[status], className)}>
      {PARSE_STATUS_LABELS[status]}
    </span>
  )
}
