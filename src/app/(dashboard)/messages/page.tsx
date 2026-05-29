'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Phone, Mail, MessageSquare, ArrowUp, ArrowDown, Sparkles, Search } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MessageThread } from '@/components/messages/MessageThread'
import { MessageComposer } from '@/components/messages/MessageComposer'
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import { createClient } from '@/lib/supabase/client'
import { FOLLOW_UP_STATUS_COLORS, FOLLOW_UP_STATUS_LABELS } from '@/lib/utils/constants'
import { formatRelative, truncate } from '@/lib/utils/formatters'
import type { FollowUp, FollowUpChannel } from '@/lib/types/database'

type FollowUpRow = FollowUp & {
  candidate: { id: string; full_name: string } | null
}

const CHANNEL_ICONS: Record<FollowUpChannel, React.ElementType> = {
  whatsapp: Phone,
  email:    Mail,
  sms:      MessageSquare,
}

const CHANNEL_COLORS: Record<FollowUpChannel, string> = {
  whatsapp: 'text-green-600',
  email:    'text-blue-600',
  sms:      'text-slate-500',
}

const FORTY_EIGHT_HOURS = 48 * 60 * 60 * 1000

export default function MessagesPage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState('awaiting')

  // Thread dialog
  const [threadCandidate, setThreadCandidate] = useState<{ id: string; name: string } | null>(null)
  const [composerOpen, setComposerOpen] = useState(false)
  const [composerCandidateId, setComposerCandidateId] = useState<string | null>(null)

  const agencyId = recruiter?.agency_id ?? ''

  const fetchFollowUps = useCallback(async () => {
    if (!agencyId) return
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('follow_ups')
      .select('*, candidate:candidates(id,full_name)')
      .eq('agency_id', agencyId)
      .order('created_at', { ascending: false })
      .limit(200)
    setFollowUps((data ?? []) as FollowUpRow[])
    setLoading(false)
  }, [agencyId])

  useEffect(() => { fetchFollowUps() }, [fetchFollowUps])

  // Filter by search
  const searched = search.trim()
    ? followUps.filter(
        (fu) =>
          fu.candidate?.full_name.toLowerCase().includes(search.toLowerCase()) ||
          fu.message_body.toLowerCase().includes(search.toLowerCase())
      )
    : followUps

  // Tab filters
  const awaitingReply = searched.filter((fu) => {
    if (fu.direction !== 'outbound') return false
    if (!['sent', 'delivered'].includes(fu.status)) return false
    const hasReply = followUps.some(
      (other) =>
        other.candidate_id === fu.candidate_id &&
        other.direction === 'inbound' &&
        Date.now() - new Date(other.created_at).getTime() < FORTY_EIGHT_HOURS
    )
    return !hasReply
  })

  const recent = searched.slice(0, 50)

  const tabData: Record<string, FollowUpRow[]> = {
    awaiting: awaitingReply,
    recent,
    all: searched,
  }

  const displayedRows = tabData[activeTab] ?? []

  // Thread: all messages for the selected candidate
  const threadMessages = threadCandidate
    ? followUps.filter((fu) => fu.candidate_id === threadCandidate.id)
    : []

  function openComposer(candidateId: string) {
    setComposerCandidateId(candidateId)
    setComposerOpen(true)
  }

  function openNewMessage() {
    setComposerCandidateId(null)
    setComposerOpen(true)
  }

  if (recruiterLoading) return <PageSkeleton />

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Messages</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            Follow-up inbox — WhatsApp and email messages
          </p>
        </div>
        <Button size="sm" className="gap-1.5 h-8 text-xs" onClick={openNewMessage}>
          <Mail size={13} />
          New Message
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand-text-muted)' }} />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by candidate or message…"
          className="h-8 pl-8 text-sm"
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList variant="line" className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-0">
          {[
            { value: 'awaiting', label: `Awaiting Reply (${awaitingReply.length})` },
            { value: 'recent',   label: 'Recent' },
            { value: 'all',      label: `All (${searched.length})` },
          ].map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="rounded-none border-b-2 border-transparent data-active:border-[var(--brand-accent)] data-active:text-[var(--brand-accent)] px-4 py-2.5 text-sm font-medium bg-transparent h-auto flex-none"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {['awaiting', 'recent', 'all'].map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-4">
            {loading ? (
              <ListSkeleton />
            ) : tabData[tab].length === 0 ? (
              <EmptyState tab={tab} />
            ) : (
              <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
                {tabData[tab].map((fu, idx) => {
                  const ChannelIcon = CHANNEL_ICONS[fu.channel] ?? MessageSquare
                  const statusCls = FOLLOW_UP_STATUS_COLORS[fu.status] ?? 'bg-slate-100 text-slate-600'
                  const isLast = idx === tabData[tab].length - 1

                  return (
                    <button
                      key={fu.id}
                      className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors ${isLast ? '' : 'border-b'}`}
                      style={{ borderColor: 'var(--brand-border)' }}
                      onClick={() =>
                        setThreadCandidate(
                          fu.candidate
                            ? { id: fu.candidate.id, name: fu.candidate.full_name }
                            : null
                        )
                      }
                    >
                      {/* Channel + direction */}
                      <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                        <ChannelIcon size={15} className={CHANNEL_COLORS[fu.channel]} />
                        {fu.direction === 'outbound'
                          ? <ArrowUp size={9} className="text-blue-500" />
                          : <ArrowDown size={9} className="text-green-500" />}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {fu.candidate ? (
                            <Link
                              href={`/candidates/${fu.candidate.id}`}
                              className="text-sm font-medium hover:underline"
                              style={{ color: 'var(--brand-text-primary)' }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {fu.candidate.full_name}
                            </Link>
                          ) : (
                            <span className="text-sm font-medium" style={{ color: 'var(--brand-text-muted)' }}>
                              Unknown candidate
                            </span>
                          )}
                          {fu.ai_drafted && (
                            <span className="ai-badge !text-[9px] !px-1 !py-0">
                              <Sparkles size={7} className="inline mr-0.5" />AI
                            </span>
                          )}
                        </div>
                        <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--brand-text-muted)' }}>
                          {truncate(fu.message_body, 100)}
                        </p>
                      </div>

                      {/* Right meta */}
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${statusCls}`}>
                          {FOLLOW_UP_STATUS_LABELS[fu.status]}
                        </span>
                        <span className="text-[10px]" style={{ color: 'var(--brand-text-muted)' }}>
                          {formatRelative(fu.sent_at ?? fu.created_at)}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Thread dialog */}
      <Dialog open={!!threadCandidate} onOpenChange={(o) => { if (!o) setThreadCandidate(null) }}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {threadCandidate?.name ?? 'Conversation'}
            </DialogTitle>
          </DialogHeader>
          <MessageThread
            followUps={threadMessages}
            onSendReply={() => {
              if (threadCandidate) openComposer(threadCandidate.id)
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Composer */}
      {composerOpen && (
        <MessageComposer
          open={composerOpen}
          onClose={() => {
            setComposerOpen(false)
            setComposerCandidateId(null)
            fetchFollowUps()
          }}
          candidateId={composerCandidateId ?? ''}
          agencyId={agencyId}
          recruiterId={recruiter?.id ?? ''}
        />
      )}
    </div>
  )
}

function EmptyState({ tab }: { tab: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Mail size={32} style={{ color: 'var(--brand-text-muted)' }} className="mb-3 opacity-30" />
      <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
        {tab === 'awaiting' ? 'No messages awaiting reply' : 'No messages yet'}
      </p>
      <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
        {tab === 'awaiting'
          ? 'All sent messages have received a reply.'
          : "Send your first follow-up from a candidate’s profile."}
      </p>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between">
        <div className="space-y-2"><Skeleton className="h-6 w-28" /><Skeleton className="h-4 w-48" /></div>
        <Skeleton className="h-8 w-32" />
      </div>
      <Skeleton className="h-8 w-72" />
      <ListSkeleton />
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b last:border-0 flex items-center gap-3" style={{ borderColor: 'var(--brand-border)' }}>
          <Skeleton className="h-8 w-6 rounded" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-full max-w-xs" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  )
}
