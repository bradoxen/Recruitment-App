import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CandidateDetailClient } from '@/components/candidates/CandidateDetailClient'
import type { Candidate, Application, Document, FollowUp, AuditLog } from '@/lib/types/database'

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('candidates').select('full_name').eq('id', id).single()
  const row = data as { full_name: string } | null
  return { title: row ? `${row.full_name} — ProStaff` : 'Candidate — ProStaff' }
}

export default async function CandidateDetailPage({ params, searchParams }: Props) {
  const { id } = await params
  const { tab } = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: recruiter } = await supabase
    .from('recruiters')
    .select('id, agency_id, full_name, role')
    .eq('auth_user_id', user?.id ?? '')
    .single()

  const agencyId = (recruiter as { agency_id: string } | null)?.agency_id ?? ''

  const [
    { data: candidate },
    { data: applications },
    { data: documents },
    { data: messages },
    { data: timeline },
  ] = await Promise.all([
    supabase
      .from('candidates')
      .select('*, assigned_recruiter:recruiters!candidates_assigned_recruiter_id_fkey(id,full_name,email)')
      .eq('id', id)
      .eq('agency_id', agencyId)
      .single(),

    supabase
      .from('applications')
      .select('*, job:jobs(id,title,client:clients(company_name))')
      .eq('candidate_id', id)
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false }),

    supabase
      .from('documents')
      .select('*')
      .eq('candidate_id', id)
      .eq('agency_id', agencyId)
      .order('uploaded_at', { ascending: false }),

    supabase
      .from('follow_ups')
      .select('*')
      .eq('candidate_id', id)
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false }),

    supabase
      .from('audit_log')
      .select('*')
      .eq('entity_id', id)
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false })
      .limit(50),
  ])

  if (!candidate) notFound()

  return (
    <CandidateDetailClient
      candidate={candidate as Candidate}
      applications={(applications ?? []) as Application[]}
      documents={(documents ?? []) as Document[]}
      messages={(messages ?? []) as FollowUp[]}
      timeline={(timeline ?? []) as AuditLog[]}
      recruiterId={(recruiter as { id: string } | null)?.id ?? ''}
      agencyId={agencyId}
      initialTab={tab ?? 'profile'}
    />
  )
}
