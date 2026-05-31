'use client'

import { useEffect, useState } from 'react'
import { createClient, createDynamicClient } from '@/lib/supabase/client'
import type { Recruiter } from '@/lib/types/database'

export function useCurrentRecruiter() {
  const [recruiter, setRecruiter] = useState<Recruiter | null>(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setError('Not authenticated')
        setLoading(false)
        return
      }

      // Primary lookup: by auth_user_id
      const { data: byId } = await supabase
        .from('recruiters')
        .select('*')
        .eq('auth_user_id', user.id)
        .eq('is_active', true)
        .maybeSingle()

      if (byId) {
        setRecruiter(byId as Recruiter)
        setLoading(false)
        return
      }

      // Fallback: match by email (handles fresh seed where auth_user_id wasn't set yet)
      if (user.email) {
        const { data: byEmail } = await supabase
          .from('recruiters')
          .select('*')
          .eq('email', user.email)
          .eq('is_active', true)
          .maybeSingle()

        if (byEmail) {
          // Auto-link this auth user to the recruiter record so future lookups are instant
          createDynamicClient()
            .from('recruiters')
            .update({ auth_user_id: user.id })
            .eq('id', (byEmail as Recruiter).id)
            .then(({ error: linkErr }) => {
              if (linkErr) console.warn('[use-current-recruiter] Auto-link failed:', linkErr.message)
            })

          setRecruiter(byEmail as Recruiter)
          setLoading(false)
          return
        }
      }

      console.warn(
        '[use-current-recruiter] No recruiter record found.',
        'auth_user_id:', user.id,
        'email:', user.email,
      )
      setError('No recruiter profile found for this account. Run the seed script or create a recruiter record.')
      setLoading(false)
    }

    load()
  }, [])

  return { recruiter, loading, error }
}
