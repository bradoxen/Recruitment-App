'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Client } from '@/lib/types/database'

export interface ClientFilters {
  search: string
  sortBy: 'company_name' | 'created_at'
  sortDir: 'asc' | 'desc'
}

export const DEFAULT_CLIENT_FILTERS: ClientFilters = {
  search:  '',
  sortBy:  'company_name',
  sortDir: 'asc',
}

const PAGE_SIZE = 25

export function useClients(agencyId: string, filters: ClientFilters, page: number) {
  const [clients, setClients] = useState<Client[]>([])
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
      .from('clients')
      .select('*', { count: 'exact' })
      .eq('agency_id', agencyId)
      .range(from, to)
      .order(filters.sortBy, { ascending: filters.sortDir === 'asc' })

    if (filters.search.trim()) {
      query = query.or(
        `company_name.ilike.%${filters.search}%,industry.ilike.%${filters.search}%`
      )
    }

    const { data, count, error: err } = await query

    if (err) {
      setError(err.message)
    } else {
      setClients((data as Client[]) ?? [])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [agencyId, filters, page])

  useEffect(() => { fetch() }, [fetch])

  return { clients, total, loading, error, refetch: fetch, pageSize: PAGE_SIZE }
}
