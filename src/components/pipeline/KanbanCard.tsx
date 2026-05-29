'use client'

import Link from 'next/link'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { MoreHorizontal, Sparkles, Clock } from 'lucide-react'
import { differenceInDays } from 'date-fns'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Application } from '@/lib/types/database'

export type ApplicationWithCandidate = Application & {
  candidate: {
    id: string
    full_name: string
    primary_role: string | null
    source: string | null
    ai_summary: string | null
  }
}

const SOURCE_COLORS: Record<string, string> = {
  whatsapp:       'bg-green-100 text-green-700',
  email:          'bg-blue-100 text-blue-700',
  job_board:      'bg-purple-100 text-purple-700',
  referral:       'bg-amber-100 text-amber-700',
  walk_in:        'bg-slate-100 text-slate-600',
  manual_upload:  'bg-teal-100 text-teal-700',
  website_form:   'bg-indigo-100 text-indigo-700',
}

interface Props {
  application: ApplicationWithCandidate
  onReject: (app: ApplicationWithCandidate) => void
  onSendFollowUp: (candidateId: string) => void
  onScheduleInterview: (candidateId: string, applicationId: string) => void
  isOverlay?: boolean
}

export function KanbanCard({ application, onReject, onSendFollowUp, onScheduleInterview, isOverlay = false }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: application.id,
    data: { application },
  })

  const cand = application.candidate
  const daysInStatus = differenceInDays(new Date(), new Date(application.status_changed_at))
  const isStuck = daysInStatus > 7
  const sourceColor = cand.source ? (SOURCE_COLORS[cand.source] ?? 'bg-slate-100 text-slate-600') : null

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={{
        transform: isOverlay ? undefined : CSS.Translate.toString(transform),
        opacity: isDragging ? 0.3 : 1,
        cursor: isOverlay ? 'grabbing' : 'grab',
        touchAction: 'none',
        borderColor: 'var(--brand-border)',
      }}
      {...(isOverlay ? {} : { ...listeners, ...attributes })}
      className="bg-white rounded-lg border p-3 shadow-sm hover:shadow transition-shadow select-none"
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0 flex-1">
          <Link
            href={`/candidates/${cand.id}`}
            className="text-sm font-semibold leading-tight hover:underline block truncate"
            style={{ color: 'var(--brand-text-primary)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {cand.full_name}
          </Link>
          {cand.primary_role && (
            <p className="text-xs truncate mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
              {cand.primary_role}
            </p>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            className="p-0.5 rounded hover:bg-slate-100 outline-none flex-shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <MoreHorizontal size={14} style={{ color: 'var(--brand-text-muted)' }} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="bottom">
            <DropdownMenuItem>
              <Link href={`/candidates/${cand.id}`} className="w-full">View Candidate</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onSendFollowUp(cand.id)}>
              Send Follow-up
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onScheduleInterview(cand.id, application.id)}>
              Schedule Interview
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => onReject(application)}
            >
              Reject
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-center gap-2 mt-2 flex-wrap">
        {sourceColor && cand.source && (
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium capitalize ${sourceColor}`}>
            {cand.source.replace(/_/g, ' ')}
          </span>
        )}
        <span
          className="flex items-center gap-0.5 text-[10px]"
          style={{ color: isStuck ? 'var(--brand-warning)' : 'var(--brand-text-muted)' }}
        >
          <Clock size={10} />
          {daysInStatus === 0 ? 'Today' : `${daysInStatus}d`}
          {isStuck && ' ⚠'}
        </span>
      </div>

      {cand.ai_summary && (
        <div className="mt-2 flex items-start gap-1">
          <Sparkles size={9} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--brand-accent)' }} />
          <p className="text-[10px] leading-relaxed" style={{ color: 'var(--brand-text-muted)' }}>
            {cand.ai_summary.length > 80 ? `${cand.ai_summary.slice(0, 80)}…` : cand.ai_summary}
          </p>
        </div>
      )}
    </div>
  )
}
