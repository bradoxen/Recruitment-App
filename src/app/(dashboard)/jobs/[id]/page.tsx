import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { JobDetailClient } from '@/components/jobs/JobDetailClient'
import type { Job, Application, AuditLog } from '@/lib/types/database'

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('jobs').select('title').eq('id', id).single()
  const row = data as { title: string } | null
  return { title: row ? `${row.title} — ProStaff` : 'Job — ProStaff' }
}

export default async function JobDetailPage({ params, searchParams }: Props) {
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
    { data: job },
    { data: applications },
    { data: timeline },
  ] = await Promise.all([
    supabase
      .from('jobs')
      .select('*, client:clients(*), assigned_recruiter:recruiters!jobs_assigned_recruiter_id_fkey(id,full_name,email)')
      .eq('id', id)
      .eq('agency_id', agencyId)
      .single(),

    supabase
      .from('applications')
      .select('*, candidate:candidates(id,full_name,email,primary_role,years_experience,parse_status,current_status,photo_url)')
      .eq('job_id', id)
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

  if (!job) notFound()

  return (
    <JobDetailClient
      job={job as Job}
      applications={(applications ?? []) as Application[]}
      timeline={(timeline ?? []) as AuditLog[]}
      recruiterId={(recruiter as { id: string } | null)?.id ?? ''}
      agencyId={agencyId}
      initialTab={tab ?? 'details'}
    />
  )
}
