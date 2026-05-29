'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { createInterview } from '@/hooks/use-interviews'
import type { Interviewer } from '@/lib/types/database'

const schema = z.object({
  candidateId:     z.string().min(1, 'Candidate is required'),
  jobId:           z.string().optional(),
  interviewType:   z.enum(['phone_screen', 'video', 'in_person', 'client_interview']),
  scheduledDate:   z.string().min(1, 'Date is required'),
  scheduledTime:   z.string().min(1, 'Time is required'),
  durationMinutes: z.number().default(60),
  timezone:        z.string().default('UTC'),
  meetingLink:     z.string().optional(),
  location:        z.string().optional(),
  recruiterNotes:  z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface CandidateOption { id: string; full_name: string }
interface JobOption { id: string; title: string; client_id: string | null }

interface Props {
  open: boolean
  onClose: () => void
  onScheduled: () => void
  candidateId?: string
  applicationId?: string
  agencyId: string
  recruiterId: string
}

const DURATIONS = [15, 30, 45, 60, 90, 120]
const TYPE_LABELS = {
  phone_screen:     'Phone Screen',
  video:            'Video Interview',
  in_person:        'In Person',
  client_interview: 'Client Interview',
}

export function InterviewScheduler({ open, onClose, onScheduled, candidateId, applicationId, agencyId, recruiterId }: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [candidates, setCandidates] = useState<CandidateOption[]>([])
  const [jobs, setJobs] = useState<JobOption[]>([])
  const [interviewers, setInterviewers] = useState<Interviewer[]>([{ name: '', email: '', role: '' }])

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as unknown as Resolver<FormData>,
    defaultValues: {
      candidateId:     candidateId ?? '',
      interviewType:   'video',
      durationMinutes: 60,
      timezone:        Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  })

  const interviewType = watch('interviewType')
  const selectedCandidateId = watch('candidateId')

  // Fetch candidates and jobs when dialog opens
  useEffect(() => {
    if (!open || !agencyId) return
    const supabase = createClient()

    supabase.from('candidates').select('id,full_name').eq('agency_id', agencyId).order('full_name')
      .then(({ data }) => setCandidates((data ?? []) as CandidateOption[]))

    supabase.from('jobs').select('id,title,client_id').eq('agency_id', agencyId).in('status', ['open', 'on_hold']).order('title')
      .then(({ data }) => setJobs((data ?? []) as JobOption[]))
  }, [open, agencyId])

  useEffect(() => {
    if (open) {
      reset({
        candidateId:     candidateId ?? '',
        interviewType:   'video',
        durationMinutes: 60,
        timezone:        Intl.DateTimeFormat().resolvedOptions().timeZone,
      })
      setInterviewers([{ name: '', email: '', role: '' }])
    }
  }, [open, candidateId, reset])

  function addInterviewer() {
    setInterviewers((prev) => [...prev, { name: '', email: '', role: '' }])
  }

  function removeInterviewer(idx: number) {
    setInterviewers((prev) => prev.filter((_, i) => i !== idx))
  }

  function updateInterviewer(idx: number, field: keyof Interviewer, value: string) {
    setInterviewers((prev) => prev.map((iv, i) => i === idx ? { ...iv, [field]: value } : iv))
  }

  async function onSubmit(data: FormData) {
    const validInterviewers = interviewers.filter((iv) => iv.name && iv.email)
    if (validInterviewers.length === 0) {
      toast.error('Add at least one interviewer with name and email.')
      return
    }
    if (data.interviewType === 'video' && !data.meetingLink) {
      toast.error('Meeting link is required for video interviews.')
      return
    }

    const scheduledAt = new Date(`${data.scheduledDate}T${data.scheduledTime}`).toISOString()
    if (new Date(scheduledAt) <= new Date()) {
      toast.error('Interview must be scheduled in the future.')
      return
    }

    setSubmitting(true)

    const job = jobs.find((j) => j.id === data.jobId)

    const { success, error } = await createInterview({
      candidateId:     data.candidateId,
      applicationId,
      jobId:           data.jobId,
      clientId:        job?.client_id ?? undefined,
      interviewType:   data.interviewType,
      scheduledAt,
      durationMinutes: data.durationMinutes,
      timezone:        data.timezone,
      meetingLink:     data.meetingLink,
      location:        data.location,
      interviewers:    validInterviewers,
      recruiterNotes:  data.recruiterNotes,
      agencyId,
      recruiterId,
    })

    if (success) {
      toast.success('Interview scheduled')
      onScheduled()
      onClose()
    } else {
      toast.error(error ?? 'Failed to schedule interview')
    }
    setSubmitting(false)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto" showCloseButton>
        <DialogHeader>
          <DialogTitle>Schedule Interview</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {/* Candidate */}
          {!candidateId && (
            <div className="space-y-1">
              <Label>Candidate <span className="text-red-500">*</span></Label>
              <Select value={selectedCandidateId} onValueChange={(v) => { if (v !== null) setValue('candidateId', v) }}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Select candidate…" /></SelectTrigger>
                <SelectContent>
                  {candidates.map((c) => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.candidateId && <p className="text-xs text-red-500">{errors.candidateId.message}</p>}
            </div>
          )}

          {/* Job */}
          <div className="space-y-1">
            <Label>Job (optional)</Label>
            <Select value={watch('jobId') ?? ''} onValueChange={(v) => { if (v !== null) setValue('jobId', v || undefined) }}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Select job…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">— No job —</SelectItem>
                {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Type + Duration */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Interview Type <span className="text-red-500">*</span></Label>
              <Select value={interviewType} onValueChange={(v) => { if (v !== null) setValue('interviewType', v as FormData['interviewType']) }}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Duration</Label>
              <Select
                value={String(watch('durationMinutes'))}
                onValueChange={(v) => { if (v !== null) setValue('durationMinutes', Number(v)) }}
              >
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((d) => <SelectItem key={d} value={String(d)}>{d} min</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Date + Time */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="sched-date">Date <span className="text-red-500">*</span></Label>
              <Input id="sched-date" type="date" {...register('scheduledDate')} className="h-9" min={new Date().toISOString().slice(0, 10)} />
              {errors.scheduledDate && <p className="text-xs text-red-500">{errors.scheduledDate.message}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="sched-time">Time <span className="text-red-500">*</span></Label>
              <Input id="sched-time" type="time" {...register('scheduledTime')} className="h-9" />
              {errors.scheduledTime && <p className="text-xs text-red-500">{errors.scheduledTime.message}</p>}
            </div>
          </div>

          {/* Meeting link — required for video */}
          {(interviewType === 'video' || interviewType === 'client_interview') && (
            <div className="space-y-1">
              <Label htmlFor="meeting-link">
                Meeting Link {interviewType === 'video' && <span className="text-red-500">*</span>}
              </Label>
              <Input id="meeting-link" {...register('meetingLink')} placeholder="https://zoom.us/j/..." className="h-9" />
            </div>
          )}

          {/* Location — for in_person */}
          {interviewType === 'in_person' && (
            <div className="space-y-1">
              <Label htmlFor="location">Location</Label>
              <Input id="location" {...register('location')} placeholder="Office address or building" className="h-9" />
            </div>
          )}

          {/* Interviewers */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Interviewers <span className="text-red-500">*</span></Label>
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={addInterviewer}>
                <Plus size={11} /> Add
              </Button>
            </div>
            {interviewers.map((iv, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  value={iv.name}
                  onChange={(e) => updateInterviewer(idx, 'name', e.target.value)}
                  placeholder="Name"
                  className="h-8 text-xs flex-1"
                />
                <Input
                  value={iv.email}
                  onChange={(e) => updateInterviewer(idx, 'email', e.target.value)}
                  placeholder="Email"
                  type="email"
                  className="h-8 text-xs flex-1"
                />
                <Input
                  value={iv.role}
                  onChange={(e) => updateInterviewer(idx, 'role', e.target.value)}
                  placeholder="Role"
                  className="h-8 text-xs w-24"
                />
                {interviewers.length > 1 && (
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-1.5" onClick={() => removeInterviewer(idx)}>
                    <X size={12} className="text-slate-400" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <Label htmlFor="iv-notes">Prep Notes (internal)</Label>
            <Textarea id="iv-notes" {...register('recruiterNotes')} placeholder="Topics to cover, context for the interviewer…" rows={3} className="resize-none text-sm" />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto gap-1.5">
              {submitting && <Loader2 size={13} className="animate-spin" />}
              Schedule Interview
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
