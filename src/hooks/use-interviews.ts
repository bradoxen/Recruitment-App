'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient, createDynamicClient } from '@/lib/supabase/client'
import { triggerN8nWebhook } from '@/lib/n8n/webhooks'
import type { Interview, InterviewOutcome, Interviewer } from '@/lib/types/database'

export interface InterviewFilters {
  status: '' | 'scheduled' | 'completed' | 'no_show' | 'cancelled' | 'rescheduled'
  type: '' | 'phone_screen' | 'video' | 'in_person' | 'client_interview'
  range: 'all' | 'this_week' | 'next_week'
}

export const DEFAULT_INTERVIEW_FILTERS: InterviewFilters = {
  status: 'scheduled',
  type:   '',
  range:  'all',
}

export function useInterviews(agencyId: string, filters: InterviewFilters) {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!agencyId) return
    setLoading(true)
    const supabase = createClient()

    let query = supabase
      .from('interviews')
      .select('*, candidate:candidates(id,full_name,primary_role), job:jobs(id,title,client:clients(company_name))')
      .eq('agency_id', agencyId)
      .order('scheduled_at', { ascending: true })

    if (filters.status) query = query.eq('status', filters.status)
    if (filters.type) query = query.eq('interview_type', filters.type)

    if (filters.range !== 'all') {
      const now = new Date()
      let start: Date, end: Date
      if (filters.range === 'this_week') {
        const day = now.getDay()
        start = new Date(now); start.setDate(now.getDate() - day); start.setHours(0, 0, 0, 0)
        end = new Date(start); end.setDate(start.getDate() + 6); end.setHours(23, 59, 59, 999)
      } else {
        const day = now.getDay()
        start = new Date(now); start.setDate(now.getDate() - day + 7); start.setHours(0, 0, 0, 0)
        end = new Date(start); end.setDate(start.getDate() + 6); end.setHours(23, 59, 59, 999)
      }
      query = query.gte('scheduled_at', start.toISOString()).lte('scheduled_at', end.toISOString())
    }

    const { data } = await query
    setInterviews((data ?? []) as Interview[])
    setLoading(false)
  }, [agencyId, filters])

  useEffect(() => { fetch() }, [fetch])

  return { interviews, loading, refetch: fetch }
}

export function useUpcomingInterviews(agencyId: string) {
  const [upcoming, setUpcoming] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!agencyId) return
    const supabase = createClient()
    const now = new Date()
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000)

    supabase
      .from('interviews')
      .select('*, candidate:candidates(id,full_name), job:jobs(id,title)')
      .eq('agency_id', agencyId)
      .eq('status', 'scheduled')
      .gte('scheduled_at', now.toISOString())
      .lte('scheduled_at', in24h.toISOString())
      .order('scheduled_at', { ascending: true })
      .then(({ data }) => {
        setUpcoming((data ?? []) as Interview[])
        setLoading(false)
      })
  }, [agencyId])

  return { upcoming, loading }
}

export interface CreateInterviewData {
  candidateId: string
  applicationId?: string
  jobId?: string
  clientId?: string
  interviewType: 'phone_screen' | 'video' | 'in_person' | 'client_interview'
  scheduledAt: string
  durationMinutes: number
  timezone: string
  meetingLink?: string
  location?: string
  interviewers: Interviewer[]
  recruiterNotes?: string
  agencyId: string
  recruiterId: string
}

export async function createInterview(data: CreateInterviewData): Promise<{ success: boolean; interviewId?: string; error?: string }> {
  const supabase = createDynamicClient()

  const { data: interview, error } = await supabase
    .from('interviews')
    .insert({
      agency_id:        data.agencyId,
      candidate_id:     data.candidateId,
      application_id:   data.applicationId ?? null,
      job_id:           data.jobId ?? null,
      client_id:        data.clientId ?? null,
      interview_type:   data.interviewType,
      scheduled_at:     data.scheduledAt,
      duration_minutes: data.durationMinutes,
      timezone:         data.timezone,
      meeting_link:     data.meetingLink ?? null,
      location:         data.location ?? null,
      interviewers:     data.interviewers,
      recruiter_notes:  data.recruiterNotes ?? null,
      status:           'scheduled',
      reminder_sent_24h: false,
      reminder_sent_1h:  false,
    })
    .select('id')
    .single()

  if (error) return { success: false, error: error.message }

  const interviewId = (interview as { id: string }).id

  // Update application status if applicationId provided
  if (data.applicationId) {
    await supabase
      .from('applications')
      .update({
        status:             'interview_scheduled',
        status_changed_by:  data.recruiterId,
        status_changed_at:  new Date().toISOString(),
      })
      .eq('id', data.applicationId)
  }

  await supabase.from('audit_log').insert({
    agency_id:   data.agencyId,
    actor_type:  'recruiter',
    actor_id:    data.recruiterId,
    action:      'interview_scheduled',
    entity_type: 'interview',
    entity_id:   interviewId,
    details: {
      candidate_id:   data.candidateId,
      interview_type: data.interviewType,
      scheduled_at:   data.scheduledAt,
    },
  })

  // Trigger n8n for interview invite — non-blocking
  triggerN8nWebhook('/webhook/interview-invite', {
    interviewId,
    candidateId: data.candidateId,
    interviewType: data.interviewType,
    scheduledAt: data.scheduledAt,
    meetingLink: data.meetingLink,
    agencyId: data.agencyId,
  }).catch((err) => console.warn('[n8n interview]', err))

  return { success: true, interviewId }
}

export async function updateInterviewNotes({
  interviewId,
  agencyId,
  recruiterId,
  recruiterNotes,
  interviewerFeedback,
  outcome,
}: {
  interviewId: string
  agencyId: string
  recruiterId: string
  recruiterNotes: string
  interviewerFeedback: string
  outcome: InterviewOutcome
}): Promise<{ success: boolean; error?: string }> {
  const supabase = createDynamicClient()

  const { error } = await supabase
    .from('interviews')
    .update({
      status:               'completed',
      recruiter_notes:      recruiterNotes,
      interviewer_feedback: interviewerFeedback,
      outcome,
      outcome_set_by:       recruiterId,
    })
    .eq('id', interviewId)

  if (error) return { success: false, error: error.message }

  await supabase.from('audit_log').insert({
    agency_id:   agencyId,
    actor_type:  'recruiter',
    actor_id:    recruiterId,
    action:      'interview_completed',
    entity_type: 'interview',
    entity_id:   interviewId,
    details:     { outcome },
  })

  return { success: true }
}
