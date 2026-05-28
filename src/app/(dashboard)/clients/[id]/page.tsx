import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ClientDetailClient } from '@/components/clients/ClientDetailClient'
import type { Client, Job, Application, AuditLog } from '@/lib/types/database'

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('clients').select('company_name').eq('id', id).single()
  const row = data as { company_name: string } | null
  return { title: row ? `${row.company_name} — ProStaff` : 'Client — ProStaff' }
}

export default async function ClientDetailPage({ params, searchParams }: Props) {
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
    { data: client },
    { data: jobs },
    { data: timeline },
  ] = await Promise.all([
    supabase
      .from('clients')
      .select('*')
      .eq('id', id)
      .eq('agency_id', agencyId)
      .single(),

    supabase
      .from('jobs')
      .select('*')
      .eq('client_id', id)
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false }),

    supabase
      .from('audit_log')
      .select('*')
      .eq('entity_type', 'client')
      .eq('entity_id', id)
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false })
      .limit(50),
  ])

  if (!client) notFound()

  // Fetch placed applications for jobs belonging to this client
  const jobIds = (jobs ?? []).map((j: { id: string }) => j.id)
  let placements: Application[] = []
  if (jobIds.length > 0) {
    const { data: placementData } = await supabase
      .from('applications')
      .select('*, candidate:candidates(id,full_name,primary_role), job:jobs(id,title)')
      .in('job_id', jobIds)
      .eq('status', 'placed')
      .eq('agency_id', agencyId)
      .order('status_changed_at', { ascending: false })
    placements = (placementData ?? []) as Application[]
  }

  return (
    <ClientDetailClient
      client={client as Client}
      jobs={(jobs ?? []) as Job[]}
      placements={placements}
      timeline={(timeline ?? []) as AuditLog[]}
      recruiterId={(recruiter as { id: string } | null)?.id ?? ''}
      agencyId={agencyId}
      initialTab={tab ?? 'overview'}
    />
  )
}
