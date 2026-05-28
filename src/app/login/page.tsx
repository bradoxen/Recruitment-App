'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Loader2, BriefcaseBusiness } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      toast.error('Invalid email or password. Please try again.')
      setLoading(false)
      return
    }

    router.push('/')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div
        className="hidden lg:flex lg:w-[420px] flex-col justify-between p-10"
        style={{ backgroundColor: 'var(--brand-primary)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <BriefcaseBusiness size={20} className="text-white" />
          </div>
          <span className="text-white font-semibold text-lg">ProStaff</span>
        </div>

        <div>
          <h1 className="text-white text-3xl font-bold leading-tight mb-4">
            Recruitment operations,<br />powered by AI
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Parse CVs, match candidates to jobs, manage documents,
            and track every placement — all in one place.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Candidates tracked', value: '50+' },
            { label: 'Active jobs', value: '10' },
            { label: 'Placements', value: '3' },
            { label: 'AI summaries', value: '100%' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg p-4"
              style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
            >
              <div className="text-white text-xl font-bold">{stat.value}</div>
              <div className="text-slate-400 text-xs mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              <BriefcaseBusiness size={20} className="text-white" />
            </div>
            <span className="font-semibold text-lg" style={{ color: 'var(--brand-primary)' }}>
              ProStaff
            </span>
          </div>

          <h2 className="text-2xl font-bold mb-1" style={{ color: 'var(--brand-text-primary)' }}>
            Sign in
          </h2>
          <p className="text-sm mb-8" style={{ color: 'var(--brand-text-muted)' }}>
            Enter your credentials to access the platform
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@prostaff.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading}
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <p className="mt-8 text-xs text-center" style={{ color: 'var(--brand-text-muted)' }}>
            Access restricted to authorized team members only.
          </p>
        </div>
      </div>
    </div>
  )
}
