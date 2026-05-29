'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { KanbanColumn } from './KanbanColumn'
import { KanbanCard, type ApplicationWithCandidate } from './KanbanCard'
import { MessageComposer } from '@/components/messages/MessageComposer'
import { createDynamicClient } from '@/lib/supabase/client'
import { APPLICATION_STATUS_LABELS } from '@/lib/utils/constants'
import type { ApplicationStatus } from '@/lib/types/database'

const ACTIVE_STATUSES: ApplicationStatus[] = [
  'applied',
  'screening',
  'shortlisted',
  'interview_scheduled',
  'interviewed',
  'submitted_to_client',
  'client_approved',
  'offered',
  'placed',
]

const ARCHIVED_STATUSES: ApplicationStatus[] = [
  'rejected_by_recruiter',
  'rejected_by_client',
  'withdrew',
  'archived',
]

const CRITICAL_STATUSES: ApplicationStatus[] = [
  'rejected_by_recruiter',
  'placed',
  'submitted_to_client',
]

interface PendingMove {
  appId: string
  oldStatus: ApplicationStatus
  newStatus: ApplicationStatus
  candidateName: string
  jobTitle?: string
}

interface Props {
  applications: ApplicationWithCandidate[]
  recruiterId: string
  agencyId: string
  showArchived: boolean
  jobTitle?: string
}

export function KanbanBoard({ applications: initialApplications, recruiterId, agencyId, showArchived, jobTitle }: Props) {
  const [localApps, setLocalApps] = useState<ApplicationWithCandidate[]>(initialApplications)
  const [activeApp, setActiveApp] = useState<ApplicationWithCandidate | null>(null)
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null)
  const [composerCandidateId, setComposerCandidateId] = useState<string | null>(null)
  const [schedulerOpen, setSchedulerOpen] = useState(false)
  const [schedulerCandidateId, setSchedulerCandidateId] = useState<string | null>(null)
  const [schedulerApplicationId, setSchedulerApplicationId] = useState<string | null>(null)

  useEffect(() => {
    setLocalApps(initialApplications)
  }, [initialApplications])

  // Realtime: update cards when another recruiter moves one
  useEffect(() => {
    if (!agencyId) return
    const supabase = createDynamicClient()

    const channel = supabase
      .channel('pipeline-realtime')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'applications' }, (payload) => {
        const updated = payload.new as {
          id: string
          status: ApplicationStatus
          status_changed_at: string
          status_changed_by: string | null
        }
        setLocalApps((prev) =>
          prev.map((a) =>
            a.id === updated.id
              ? { ...a, status: updated.status, status_changed_at: updated.status_changed_at, status_changed_by: updated.status_changed_by }
              : a
          )
        )
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [agencyId])

  const executeMove = useCallback(async (move: PendingMove) => {
    const { appId, oldStatus, newStatus, candidateName } = move
    const now = new Date().toISOString()

    // Optimistic update
    setLocalApps((prev) =>
      prev.map((a) =>
        a.id === appId
          ? { ...a, status: newStatus, status_changed_at: now, status_changed_by: recruiterId }
          : a
      )
    )
    setPendingMove(null)

    const supabase = createDynamicClient()
    try {
      const { error } = await supabase
        .from('applications')
        .update({ status: newStatus, status_changed_by: recruiterId, status_changed_at: now })
        .eq('id', appId)

      if (error) throw error

      await supabase.from('audit_log').insert({
        agency_id: agencyId,
        actor_type: 'recruiter',
        actor_id: recruiterId,
        action: 'status_changed',
        entity_type: 'application',
        entity_id: appId,
        details: { from: oldStatus, to: newStatus },
      })

      toast.success(`Moved ${candidateName} to ${APPLICATION_STATUS_LABELS[newStatus]}`)
    } catch {
      // Rollback on failure
      setLocalApps((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: oldStatus } : a))
      )
      toast.error('Failed to update status. Please try again.')
    }
  }, [agencyId, recruiterId])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragStart(event: DragStartEvent) {
    const app = localApps.find((a) => a.id === event.active.id)
    setActiveApp(app ?? null)
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveApp(null)
    const { active, over } = event
    if (!over) return

    const appId = active.id as string
    const newStatus = over.id as ApplicationStatus
    const app = localApps.find((a) => a.id === appId)
    if (!app || app.status === newStatus) return

    const move: PendingMove = {
      appId,
      oldStatus: app.status,
      newStatus,
      candidateName: app.candidate.full_name,
      jobTitle,
    }

    if (CRITICAL_STATUSES.includes(newStatus)) {
      setPendingMove(move)
    } else {
      executeMove(move)
    }
  }

  function handleReject(app: ApplicationWithCandidate) {
    setPendingMove({
      appId: app.id,
      oldStatus: app.status,
      newStatus: 'rejected_by_recruiter',
      candidateName: app.candidate.full_name,
      jobTitle,
    })
  }

  function handleSendFollowUp(candidateId: string) {
    setComposerCandidateId(candidateId)
  }

  function handleScheduleInterview(candidateId: string, applicationId: string) {
    setSchedulerCandidateId(candidateId)
    setSchedulerApplicationId(applicationId)
    setSchedulerOpen(true)
    toast.info('Interview scheduler coming soon')
  }

  // Group apps into columns
  const byStatus = new Map<ApplicationStatus, ApplicationWithCandidate[]>()
  for (const status of [...ACTIVE_STATUSES, ...ARCHIVED_STATUSES]) {
    byStatus.set(status, [])
  }
  for (const app of localApps) {
    const list = byStatus.get(app.status)
    if (list) list.push(app)
  }

  const columns = showArchived
    ? [...ACTIVE_STATUSES, ...ARCHIVED_STATUSES]
    : ACTIVE_STATUSES

  // Archived summary counts (shown at bottom when archived is hidden)
  const hiddenRejected = (byStatus.get('rejected_by_recruiter')?.length ?? 0) +
    (byStatus.get('rejected_by_client')?.length ?? 0)
  const hiddenWithdrew = byStatus.get('withdrew')?.length ?? 0
  const hiddenTotal = hiddenRejected + hiddenWithdrew + (byStatus.get('archived')?.length ?? 0)

  function confirmTitle() {
    if (!pendingMove) return ''
    if (pendingMove.newStatus === 'rejected_by_recruiter') return `Reject ${pendingMove.candidateName}?`
    if (pendingMove.newStatus === 'placed') return 'Confirm Placement?'
    if (pendingMove.newStatus === 'submitted_to_client') return 'Submit to Client?'
    return 'Confirm Move?'
  }

  function confirmDescription() {
    if (!pendingMove) return ''
    if (pendingMove.newStatus === 'rejected_by_recruiter')
      return `This will mark ${pendingMove.candidateName} as rejected. The action is logged in the audit trail.`
    if (pendingMove.newStatus === 'placed')
      return `Confirm that ${pendingMove.candidateName} has been successfully placed${pendingMove.jobTitle ? ` for ${pendingMove.jobTitle}` : ''}.`
    if (pendingMove.newStatus === 'submitted_to_client')
      return `Submit ${pendingMove.candidateName}'s profile to the client${pendingMove.jobTitle ? ` for ${pendingMove.jobTitle}` : ''}?`
    return ''
  }

  return (
    <>
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max">
            {columns.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                applications={byStatus.get(status) ?? []}
                onReject={handleReject}
                onSendFollowUp={handleSendFollowUp}
                onScheduleInterview={handleScheduleInterview}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeApp ? (
            <div className="rotate-1 shadow-2xl opacity-95 w-60">
              <KanbanCard application={activeApp} onReject={() => {}} onSendFollowUp={() => {}} onScheduleInterview={() => {}} isOverlay />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Hidden archived count */}
      {!showArchived && hiddenTotal > 0 && (
        <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
          Hidden:{' '}
          {hiddenRejected > 0 ? `${hiddenRejected} rejected` : ''}
          {hiddenRejected > 0 && hiddenWithdrew > 0 ? ', ' : ''}
          {hiddenWithdrew > 0 ? `${hiddenWithdrew} withdrew` : ''}
          {' '}— enable "Show archived" to view
        </p>
      )}

      {/* Confirmation dialog for critical status moves */}
      <AlertDialog
        open={!!pendingMove}
        onOpenChange={(open) => { if (!open) setPendingMove(null) }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmTitle()}</AlertDialogTitle>
            <AlertDialogDescription>{confirmDescription()}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={pendingMove?.newStatus === 'rejected_by_recruiter' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
              onClick={() => { if (pendingMove) executeMove(pendingMove) }}
            >
              {pendingMove?.newStatus === 'rejected_by_recruiter' ? 'Reject' : 'Confirm'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Follow-up composer */}
      {composerCandidateId && (
        <MessageComposer
          open={!!composerCandidateId}
          onClose={() => setComposerCandidateId(null)}
          candidateId={composerCandidateId}
          agencyId={agencyId}
          recruiterId={recruiterId}
        />
      )}
    </>
  )
}
