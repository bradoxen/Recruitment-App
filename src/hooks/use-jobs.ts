'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Job, JobStatus, JobPriority } from '@/lib/types/database'

export interface JobFilters {
  search: string
  status: JobStatus | ''
  priority: JobPriority | ''
  roleCategory: string
  clientId: string
  sortBy: 'created_at' | 'deadline_date' | 'title'
  sortDir: 'asc' | 'desc'
}

export const DEFAULT_JOB_FILTERS: JobFilters = {
  search:       '',
  status:       '',
  priority:     '',
  roleCategory: '',
  clientId:     '',
  sortBy:       'created_at',
  sortDir:      'desc',
}

const PAGE_SIZE = 25

export function useJobs(agencyId: string, filters: JobFilters, page: number) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!agencyId) return
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const from = page * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from('jobs')
      .select(
        '*, client:clients(id,company_name), assigned_recruiter:recruiters!jobs_assigned_recruiter_id_fkey(id,full_name)',
        { count: 'exact' }
      )
      .eq('agency_id', agencyId)
      .range(from, to)
      .order(filters.sortBy, { ascending: filters.sortDir === 'asc' })

    if (filters.search.trim()) {
      query = query.ilike('title', `%${filters.search}%`)
    }
    if (filters.status)       query = query.eq('status', filters.status)
    if (filters.priority)     query = query.eq('priority', filters.priority)
    if (filters.roleCategory) query = query.ilike('role_category', `%${filters.roleCategory}%`)
    if (filters.clientId)     query = query.eq('client_id', filters.clientId)

    const { data, count, error: err } = await query

    if (err) {
      setError(err.message)
    } else {
      setJobs((data as Job[]) ?? [])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [agencyId, filters, page])

  useEffect(() => { fetch() }, [fetch])

  return { jobs, total, loading, error, refetch: fetch, pageSize: PAGE_SIZE }
}
