'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Recruiter } from '@/lib/types/database'

export function useCurrentRecruiter() {
  const [recruiter, setRecruiter] = useState<Recruiter | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }

      const { data } = await supabase
        .from('recruiters')
        .select('*')
        .eq('auth_user_id', user.id)
        .single()

      setRecruiter(data as Recruiter | null)
      setLoading(false)
    }

    load()
  }, [])

  return { recruiter, loading }
}
