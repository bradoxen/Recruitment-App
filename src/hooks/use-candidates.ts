'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Candidate, ParseStatus } from '@/lib/types/database'

export interface CandidateFilters {
  search: string
  parseStatus: ParseStatus | ''
  currentStatus: string
  source: string
  sortBy: 'created_at' | 'full_name' | 'updated_at'
  sortDir: 'asc' | 'desc'
}

export const DEFAULT_FILTERS: CandidateFilters = {
  search: '',
  parseStatus: '',
  currentStatus: '',
  source: '',
  sortBy: 'created_at',
  sortDir: 'desc',
}

const PAGE_SIZE = 25

export function useCandidates(agencyId: string, filters: CandidateFilters, page: number) {
  const [candidates, setCandidates] = useState<Candidate[]>([])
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
      .from('candidates')
      .select('*, assigned_recruiter:recruiters!candidates_assigned_recruiter_id_fkey(id,full_name)', { count: 'exact' })
      .eq('agency_id', agencyId)
      .range(from, to)
      .order(filters.sortBy, { ascending: filters.sortDir === 'asc' })

    if (filters.search.trim()) {
      query = query.or(
        `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,primary_role.ilike.%${filters.search}%`
      )
    }
    if (filters.parseStatus) query = query.eq('parse_status', filters.parseStatus)
    if (filters.currentStatus) query = query.eq('current_status', filters.currentStatus)
    if (filters.source) query = query.eq('source', filters.source)

    const { data, count, error: err } = await query

    if (err) {
      setError(err.message)
    } else {
      setCandidates((data as Candidate[]) ?? [])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [agencyId, filters, page])

  useEffect(() => { fetch() }, [fetch])

  return { candidates, total, loading, error, refetch: fetch, pageSize: PAGE_SIZE }
}
