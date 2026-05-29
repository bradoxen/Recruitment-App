'use client'

import { useDroppable } from '@dnd-kit/core'
import { APPLICATION_STATUS_LABELS } from '@/lib/utils/constants'
import { KanbanCard, type ApplicationWithCandidate } from './KanbanCard'
import type { ApplicationStatus } from '@/lib/types/database'

const COLUMN_TOP_COLORS: Record<ApplicationStatus, string> = {
  applied:             '#cbd5e1',
  screening:           '#60a5fa',
  shortlisted:         '#2dd4bf',
  interview_scheduled: '#a855f7',
  interviewed:         '#6366f1',
  submitted_to_client: '#f97316',
  client_approved:     '#a3e635',
  offered:             '#22c55e',
  placed:              '#10b981',
  rejected_by_recruiter: '#f87171',
  rejected_by_client:  '#fca5a5',
  withdrew:            '#94a3b8',
  archived:            '#e2e8f0',
}

interface Props {
  status: ApplicationStatus
  applications: ApplicationWithCandidate[]
  onReject: (app: ApplicationWithCandidate) => void
  onSendFollowUp: (candidateId: string) => void
  onScheduleInterview: (candidateId: string, applicationId: string) => void
}

export function KanbanColumn({ status, applications, onReject, onSendFollowUp, onScheduleInterview }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: status })

  return (
    <div className="flex flex-col w-60 flex-shrink-0">
      {/* Column header */}
      <div
        className="rounded-t-xl border border-b-0 px-3 py-2.5 flex items-center justify-between"
        style={{
          borderTopWidth: 2,
          borderTopColor: COLUMN_TOP_COLORS[status],
          borderColor: 'var(--brand-border)',
          backgroundColor: 'var(--brand-bg)',
        }}
      >
        <span className="text-xs font-semibold truncate" style={{ color: 'var(--brand-text-primary)' }}>
          {APPLICATION_STATUS_LABELS[status]}
        </span>
        <span
          className="text-[11px] font-semibold ml-2 px-1.5 py-0.5 rounded-full flex-shrink-0"
          style={{
            backgroundColor: applications.length > 0 ? COLUMN_TOP_COLORS[status] + '33' : 'var(--brand-border)',
            color: applications.length > 0 ? COLUMN_TOP_COLORS[status] : 'var(--brand-text-muted)',
          }}
        >
          {applications.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className="flex-1 p-2 space-y-2 border border-t-0 rounded-b-xl overflow-y-auto transition-colors duration-150"
        style={{
          borderColor: 'var(--brand-border)',
          backgroundColor: isOver ? 'rgba(13, 148, 136, 0.06)' : 'transparent',
          minHeight: 180,
          maxHeight: '68vh',
        }}
      >
        {applications.map((app) => (
          <KanbanCard
            key={app.id}
            application={app}
            onReject={onReject}
            onSendFollowUp={onSendFollowUp}
            onScheduleInterview={onScheduleInterview}
          />
        ))}
      </div>
    </div>
  )
}
