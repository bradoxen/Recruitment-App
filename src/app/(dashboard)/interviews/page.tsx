'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Calendar, Plus, Video, Phone, Users, Building2, Clock, CheckCircle2, XCircle, AlertCircle, Bell } from 'lucide-react'
import { format } from 'date-fns'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { InterviewScheduler } from '@/components/interviews/InterviewScheduler'
import { InterviewNotes } from '@/components/interviews/InterviewNotes'
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import { useInterviews, useUpcomingInterviews, DEFAULT_INTERVIEW_FILTERS, type InterviewFilters } from '@/hooks/use-interviews'
import type { Interview } from '@/lib/types/database'

const TYPE_ICONS: Record<string, React.ElementType> = {
  phone_screen:     Phone,
  video:            Video,
  in_person:        Building2,
  client_interview: Users,
}

const TYPE_COLORS: Record<string, string> = {
  phone_screen:     'bg-blue-100 text-blue-700',
  video:            'bg-purple-100 text-purple-700',
  in_person:        'bg-teal-100 text-teal-700',
  client_interview: 'bg-orange-100 text-orange-700',
}

const STATUS_COLORS: Record<string, string> = {
  scheduled:   'bg-blue-100 text-blue-700',
  completed:   'bg-green-100 text-green-700',
  no_show:     'bg-red-100 text-red-600',
  cancelled:   'bg-slate-100 text-slate-500',
  rescheduled: 'bg-amber-100 text-amber-700',
}

const OUTCOME_COLORS: Record<string, string> = {
  advance: 'bg-green-100 text-green-700',
  hold:    'bg-amber-100 text-amber-700',
  decline: 'bg-red-100 text-red-600',
}

export default function InterviewsPage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [filters, setFilters] = useState<InterviewFilters>(DEFAULT_INTERVIEW_FILTERS)
  const [schedulerOpen, setSchedulerOpen] = useState(false)
  const [notesInterview, setNotesInterview] = useState<Interview | null>(null)

  const agencyId = recruiter?.agency_id ?? ''
  const { interviews, loading, refetch } = useInterviews(agencyId, filters)
  const { upcoming } = useUpcomingInterviews(agencyId)

  function handleFilter<K extends keyof InterviewFilters>(key: K, value: InterviewFilters[K]) {
    setFilters((f) => ({ ...f, [key]: value }))
  }

  if (recruiterLoading) return <PageSkeleton />

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Interviews</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            {interviews.length > 0 ? `${interviews.length} interview${interviews.length !== 1 ? 's' : ''}` : 'No interviews yet'}
          </p>
        </div>
        <Button size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setSchedulerOpen(true)}>
          <Plus size={13} />
          Schedule Interview
        </Button>
      </div>

      {/* Upcoming in 24h — prominent card */}
      {upcoming.length > 0 && (
        <div className="rounded-xl border-2 p-4 space-y-3" style={{ borderColor: 'var(--brand-accent)' }}>
          <div className="flex items-center gap-2">
            <Bell size={14} style={{ color: 'var(--brand-accent)' }} />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--brand-accent)' }}>
              {upcoming.length} interview{upcoming.length !== 1 ? 's' : ''} in the next 24 hours
            </h2>
          </div>
          {upcoming.map((iv) => {
            const cand = iv.candidate as { id: string; full_name: string } | undefined
            const job = iv.job as { id: string; title: string } | undefined
            const TypeIcon = TYPE_ICONS[iv.interview_type] ?? Video

            return (
              <div key={iv.id} className="flex items-center gap-4 rounded-lg p-3" style={{ backgroundColor: 'var(--brand-bg)', border: '1px solid var(--brand-border)' }}>
                <TypeIcon size={16} style={{ color: 'var(--brand-accent)', flexShrink: 0 }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                    {cand ? (
                      <Link href={`/candidates/${cand.id}`} className="hover:underline">{cand.full_name}</Link>
                    ) : 'Unknown candidate'}
                  </p>
                  {job && <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{job.title}</p>}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                    {format(new Date(iv.scheduled_at), 'HH:mm')}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                    {iv.duration_minutes} min
                  </p>
                </div>
                {iv.meeting_link && (
                  <a href={iv.meeting_link} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1 flex-shrink-0">
                      <Video size={11} /> Join
                    </Button>
                  </a>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={filters.status} onValueChange={(v) => { if (v !== null) handleFilter('status', v as InterviewFilters['status']) }}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="no_show">No Show</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="">All statuses</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filters.type} onValueChange={(v) => { if (v !== null) handleFilter('type', v as InterviewFilters['type']) }}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue placeholder="All types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="">All types</SelectItem>
            <SelectItem value="phone_screen">Phone Screen</SelectItem>
            <SelectItem value="video">Video</SelectItem>
            <SelectItem value="in_person">In Person</SelectItem>
            <SelectItem value="client_interview">Client Interview</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filters.range} onValueChange={(v) => { if (v !== null) handleFilter('range', v as InterviewFilters['range']) }}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All time</SelectItem>
            <SelectItem value="this_week">This week</SelectItem>
            <SelectItem value="next_week">Next week</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Interview list */}
      {loading ? (
        <ListSkeleton />
      ) : interviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Calendar size={36} style={{ color: 'var(--brand-text-muted)' }} className="mb-3 opacity-30" />
          <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>No interviews found</p>
          <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
            Schedule your first interview using the button above.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left" style={{ borderColor: 'var(--brand-border)', backgroundColor: 'var(--brand-bg)' }}>
                <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Candidate</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Job</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Type</th>
                <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Date & Time</th>
                <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Status</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Reminders</th>
                <th className="px-4 py-3 w-24" />
              </tr>
            </thead>
            <tbody>
              {interviews.map((iv) => {
                const cand = iv.candidate as { id: string; full_name: string; primary_role: string | null } | undefined
                const job = iv.job as { id: string; title: string } | undefined
                const TypeIcon = TYPE_ICONS[iv.interview_type] ?? Video
                const statusCls = STATUS_COLORS[iv.status] ?? 'bg-slate-100 text-slate-600'

                return (
                  <tr key={iv.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors" style={{ borderColor: 'var(--brand-border)' }}>
                    <td className="px-4 py-3">
                      {cand ? (
                        <>
                          <Link href={`/candidates/${cand.id}`} className="font-medium hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                            {cand.full_name}
                          </Link>
                          {cand.primary_role && (
                            <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>{cand.primary_role}</p>
                          )}
                        </>
                      ) : <span style={{ color: 'var(--brand-text-muted)' }}>—</span>}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {job ? (
                        <Link href={`/jobs/${job.id}`} className="text-sm hover:underline" style={{ color: 'var(--brand-text-muted)' }}>
                          {job.title}
                        </Link>
                      ) : <span style={{ color: 'var(--brand-text-muted)' }}>—</span>}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[iv.interview_type] ?? ''}`}>
                        <TypeIcon size={10} />
                        {iv.interview_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                        {format(new Date(iv.scheduled_at), 'dd MMM, HH:mm')}
                      </p>
                      <p className="text-xs flex items-center gap-1 mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                        <Clock size={10} /> {iv.duration_minutes} min
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusCls}`}>
                          {iv.status.replace(/_/g, ' ')}
                        </span>
                        {iv.outcome && (
                          <div>
                            <span className={`inline-flex items-center text-xs px-1.5 py-0.5 rounded-full font-medium capitalize ${OUTCOME_COLORS[iv.outcome] ?? ''}`}>
                              {iv.outcome === 'advance' && <CheckCircle2 size={9} className="mr-0.5" />}
                              {iv.outcome === 'decline' && <XCircle size={9} className="mr-0.5" />}
                              {iv.outcome === 'hold' && <AlertCircle size={9} className="mr-0.5" />}
                              {iv.outcome}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="space-y-0.5">
                        <p className="text-[10px]" style={{ color: iv.reminder_sent_24h ? 'var(--brand-success)' : 'var(--brand-text-muted)' }}>
                          {iv.reminder_sent_24h ? '✓ 24h reminder sent' : '○ 24h reminder pending'}
                        </p>
                        <p className="text-[10px]" style={{ color: iv.reminder_sent_1h ? 'var(--brand-success)' : 'var(--brand-text-muted)' }}>
                          {iv.reminder_sent_1h ? '✓ 1h reminder sent' : '○ 1h reminder pending'}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        {iv.meeting_link && (
                          <a href={iv.meeting_link} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs">
                              <Video size={11} />
                            </Button>
                          </a>
                        )}
                        {iv.status === 'scheduled' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={() => setNotesInterview(iv)}
                          >
                            Log
                          </Button>
                        )}
                        {iv.status === 'completed' && !iv.outcome && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={() => setNotesInterview(iv)}
                          >
                            Notes
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Interview scheduler modal */}
      <InterviewScheduler
        open={schedulerOpen}
        onClose={() => setSchedulerOpen(false)}
        onScheduled={refetch}
        agencyId={agencyId}
        recruiterId={recruiter?.id ?? ''}
      />

      {/* Notes/outcome dialog */}
      <Dialog open={!!notesInterview} onOpenChange={(o) => { if (!o) setNotesInterview(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Interview Notes</DialogTitle>
          </DialogHeader>
          {notesInterview && (
            <InterviewNotes
              interview={notesInterview}
              agencyId={agencyId}
              recruiterId={recruiter?.id ?? ''}
              onSaved={() => { setNotesInterview(null); refetch() }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between">
        <div className="space-y-2"><Skeleton className="h-6 w-28" /><Skeleton className="h-4 w-40" /></div>
        <Skeleton className="h-8 w-36" />
      </div>
      <ListSkeleton />
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b last:border-0 flex items-center gap-4" style={{ borderColor: 'var(--brand-border)' }}>
          <div className="flex-1 space-y-1.5"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-20" /></div>
          <Skeleton className="h-4 w-24 hidden md:block" />
          <Skeleton className="h-5 w-20 rounded-full hidden sm:block" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  )
}
