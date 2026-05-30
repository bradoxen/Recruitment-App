'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { createClient, createDynamicClient } from '@/lib/supabase/client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet'
import {
  Bell, Search, LogOut, User, Users, Briefcase, Building2, X, Menu,
  LayoutDashboard, Kanban, MessageSquare, CalendarDays, FileText,
  FolderOpen, Mail, Settings, ClipboardList, BriefcaseBusiness,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { Recruiter } from '@/lib/types/database'

// Same nav structure as Sidebar
const NAV_ITEMS = [
  { href: '/dashboard',   label: 'Dashboard',  icon: LayoutDashboard },
  { href: '/candidates',  label: 'Candidates', icon: Users },
  { href: '/jobs',        label: 'Jobs',        icon: Briefcase },
  { href: '/clients',     label: 'Clients',     icon: Building2 },
  { href: '/pipeline',    label: 'Pipeline',    icon: Kanban },
  { href: '/messages',    label: 'Messages',    icon: MessageSquare },
  { href: '/interviews',  label: 'Interviews',  icon: CalendarDays },
  { href: '/documents',   label: 'Documents',   icon: FolderOpen },
  { href: '/reports',     label: 'Reports',     icon: FileText },
  { href: '/templates',   label: 'Templates',   icon: Mail },
]
const BOTTOM_NAV = [
  { href: '/audit',    label: 'Audit Log', icon: ClipboardList },
  { href: '/settings', label: 'Settings',  icon: Settings },
]

interface HeaderProps {
  recruiter: Recruiter | null
  pageTitle?: string
}

interface SearchResult {
  id: string
  label: string
  sub: string
  href: string
  type: 'candidate' | 'job' | 'client'
}

const TYPE_ICONS = { candidate: Users, job: Briefcase, client: Building2 }
const TYPE_COLORS = { candidate: 'var(--brand-info)', job: 'var(--brand-accent)', client: '#8b5cf6' }

export function Header({ recruiter, pageTitle }: HeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Close mobile menu on route change
  useEffect(() => { setMobileMenuOpen(false) }, [pathname])

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
    toast.success('Signed out')
  }

  // ⌘K / Ctrl+K focus search
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select() }
      if (e.key === 'Escape') { setShowResults(false); searchRef.current?.blur() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Click outside → close results
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        searchRef.current && !searchRef.current.contains(e.target as Node)
      ) setShowResults(false)
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  const runSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setShowResults(false); return }
    setSearching(true)
    const supabase = createDynamicClient()
    const term = `%${q}%`
    const [{ data: candidates }, { data: jobs }, { data: clients }] = await Promise.all([
      supabase.from('candidates').select('id,full_name,primary_role').or(`full_name.ilike.${term},email.ilike.${term}`).limit(4),
      supabase.from('jobs').select('id,title,location_city').ilike('title', term).limit(3),
      supabase.from('clients').select('id,company_name,industry').ilike('company_name', term).limit(3),
    ])
    type CandRow = { id: string; full_name: string; primary_role: string | null }
    type JobRow  = { id: string; title: string; location_city: string | null }
    type CliRow  = { id: string; company_name: string; industry: string | null }
    const hits: SearchResult[] = [
      ...((candidates ?? []) as CandRow[]).map((c) => ({ id: c.id, label: c.full_name, sub: c.primary_role ?? 'Candidate', href: `/candidates/${c.id}`, type: 'candidate' as const })),
      ...((jobs ?? []) as JobRow[]).map((j) => ({ id: j.id, label: j.title, sub: j.location_city ?? 'Job', href: `/jobs/${j.id}`, type: 'job' as const })),
      ...((clients ?? []) as CliRow[]).map((cl) => ({ id: cl.id, label: cl.company_name, sub: cl.industry ?? 'Client', href: `/clients/${cl.id}`, type: 'client' as const })),
    ]
    setResults(hits)
    setShowResults(true)
    setSearching(false)
  }, [])

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    if (!query.trim()) { setResults([]); setShowResults(false); return }
    debounceTimer.current = setTimeout(() => runSearch(query), 300)
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current) }
  }, [query, runSearch])

  const initials = recruiter?.full_name
    ? recruiter.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '??'

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <>
      <header
        className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-3.5 border-b bg-white"
        style={{ borderColor: 'var(--brand-border)' }}
      >
        {/* Left: mobile hamburger + page title + search */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Hamburger — mobile only */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden p-2 -ml-1"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={20} style={{ color: 'var(--brand-text-primary)' }} />
          </Button>

          {pageTitle && (
            <h1 className="text-base font-semibold shrink-0 hidden lg:block" style={{ color: 'var(--brand-text-primary)' }}>
              {pageTitle}
            </h1>
          )}

          {/* Global search */}
          <div className="relative max-w-xs w-full hidden sm:block">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--brand-text-muted)' }} />
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => { if (results.length > 0) setShowResults(true) }}
              placeholder="Search…"
              className="pl-9 pr-16 h-9 text-sm bg-slate-50 border-slate-200"
            />
            {!query && (
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] px-1.5 py-0.5 rounded border bg-white hidden xl:flex items-center" style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-text-muted)' }}>
                ⌘K
              </kbd>
            )}
            {query && (
              <button onClick={() => { setQuery(''); setResults([]); setShowResults(false) }} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-slate-200 transition-colors">
                <X size={12} style={{ color: 'var(--brand-text-muted)' }} />
              </button>
            )}
            {showResults && (
              <div ref={dropdownRef} className="absolute top-full left-0 right-0 mt-1.5 rounded-xl border bg-white shadow-lg overflow-hidden z-50" style={{ borderColor: 'var(--brand-border)' }}>
                {searching ? (
                  <div className="px-4 py-3 text-xs" style={{ color: 'var(--brand-text-muted)' }}>Searching…</div>
                ) : results.length === 0 ? (
                  <div className="px-4 py-3 text-xs" style={{ color: 'var(--brand-text-muted)' }}>No results for &ldquo;{query}&rdquo;</div>
                ) : (
                  <div className="divide-y" style={{ borderColor: 'var(--brand-border)' }}>
                    {results.map((r) => {
                      const Icon = TYPE_ICONS[r.type]
                      return (
                        <Link key={r.id} href={r.href} onClick={() => { setShowResults(false); setQuery('') }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors">
                          <div className="w-6 h-6 rounded flex items-center justify-center shrink-0" style={{ background: `${TYPE_COLORS[r.type]}18` }}>
                            <Icon size={13} style={{ color: TYPE_COLORS[r.type] }} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate" style={{ color: 'var(--brand-text-primary)' }}>{r.label}</p>
                            <p className="text-xs truncate" style={{ color: 'var(--brand-text-muted)' }}>{r.sub}</p>
                          </div>
                          <span className="text-xs ml-auto shrink-0 capitalize" style={{ color: 'var(--brand-text-muted)' }}>{r.type}</span>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button className="p-2 rounded-lg hover:bg-slate-100 transition-colors relative" title="Notifications">
            <Bell size={18} style={{ color: 'var(--brand-text-muted)' }} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--brand-danger)' }} />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg hover:bg-slate-100 px-2 py-1.5 transition-colors outline-none cursor-pointer">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="text-xs font-semibold text-white" style={{ backgroundColor: 'var(--brand-accent)' }}>
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="text-left hidden sm:block">
                <div className="text-sm font-medium leading-tight" style={{ color: 'var(--brand-text-primary)' }}>{recruiter?.full_name ?? 'Unknown'}</div>
                <div className="text-xs capitalize" style={{ color: 'var(--brand-text-muted)' }}>{recruiter?.role ?? ''}</div>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem><User size={14} className="mr-2" />Profile</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={handleSignOut}><LogOut size={14} className="mr-2" />Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Mobile navigation sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-64 p-0 border-0" showCloseButton={false}>
          <div className="flex flex-col h-full" style={{ backgroundColor: 'var(--brand-primary)' }}>
            {/* Logo */}
            <div className="flex items-center justify-between px-4 py-5 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--brand-accent)' }}>
                  <BriefcaseBusiness size={16} className="text-white" />
                </div>
                <span className="text-white font-semibold text-[15px]">ProStaff</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 hover:text-white transition-colors p-1 rounded">
                <X size={18} />
              </button>
            </div>

            {/* Nav */}
            <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      active ? 'text-white' : 'text-slate-400 hover:text-white hover:bg-white/5',
                    )}
                    style={active ? { backgroundColor: 'var(--brand-accent)' } : undefined}
                  >
                    <Icon size={18} className="flex-shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>

            {/* Bottom nav */}
            <div className="px-2 py-3 border-t border-white/10 space-y-0.5">
              {BOTTOM_NAV.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      active ? 'text-white' : 'text-slate-400 hover:text-white hover:bg-white/5',
                    )}
                    style={active ? { backgroundColor: 'var(--brand-accent)' } : undefined}
                  >
                    <Icon size={18} className="flex-shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
