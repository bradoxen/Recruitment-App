'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Bell, Search, LogOut, User } from 'lucide-react'
import { toast } from 'sonner'
import type { Recruiter } from '@/lib/types/database'

interface HeaderProps {
  recruiter: Recruiter | null
  pageTitle?: string
}

export function Header({ recruiter, pageTitle }: HeaderProps) {
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
    toast.success('Signed out')
  }

  const initials = recruiter?.full_name
    ? recruiter.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '??'

  return (
    <header
      className="sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 border-b bg-white"
      style={{ borderColor: 'var(--brand-border)' }}
    >
      {/* Page title / search */}
      <div className="flex items-center gap-4 flex-1">
        {pageTitle && (
          <h1
            className="text-base font-semibold"
            style={{ color: 'var(--brand-text-primary)' }}
          >
            {pageTitle}
          </h1>
        )}
        <div className="relative max-w-xs w-full hidden sm:block">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--brand-text-muted)' }}
          />
          <Input
            placeholder="Search candidates, jobs…"
            className="pl-9 h-9 text-sm bg-slate-50 border-slate-200"
          />
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        <button
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors relative"
          title="Notifications"
        >
          <Bell size={18} style={{ color: 'var(--brand-text-muted)' }} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ backgroundColor: 'var(--brand-danger)' }}
          />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg hover:bg-slate-100 px-2 py-1.5 transition-colors outline-none cursor-pointer">
            <Avatar className="h-7 w-7">
              <AvatarFallback
                className="text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="text-left hidden sm:block">
              <div className="text-sm font-medium leading-tight" style={{ color: 'var(--brand-text-primary)' }}>
                {recruiter?.full_name ?? 'Unknown'}
              </div>
              <div className="text-xs capitalize" style={{ color: 'var(--brand-text-muted)' }}>
                {recruiter?.role ?? ''}
              </div>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem>
              <User size={14} className="mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={handleSignOut}
            >
              <LogOut size={14} className="mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
