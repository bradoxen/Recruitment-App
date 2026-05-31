import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import type { Recruiter } from '@/lib/types/database'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  let { data: recruiter } = await supabase
    .from('recruiters')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  // Email fallback — handles seed data where auth_user_id wasn't set yet
  if (!recruiter && user.email) {
    const { data: byEmail } = await supabase
      .from('recruiters')
      .select('*')
      .eq('email', user.email)
      .maybeSingle()

    if (byEmail) {
      recruiter = byEmail
      // Auto-link is handled client-side by use-current-recruiter hook
    }
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--brand-bg)' }}>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header recruiter={recruiter as Recruiter | null} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
