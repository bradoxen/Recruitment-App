'use client'

import { Phone, Mail, MessageSquare, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FOLLOW_UP_STATUS_COLORS, FOLLOW_UP_STATUS_LABELS } from '@/lib/utils/constants'
import { formatRelative } from '@/lib/utils/formatters'
import type { FollowUp, FollowUpChannel } from '@/lib/types/database'

interface Props {
  followUps: FollowUp[]
  onSendReply: () => void
}

const CHANNEL_ICONS: Record<FollowUpChannel, React.ElementType> = {
  whatsapp: Phone,
  email:    Mail,
  sms:      MessageSquare,
}

const CHANNEL_COLORS: Record<FollowUpChannel, string> = {
  whatsapp: 'text-green-600',
  email:    'text-blue-600',
  sms:      'text-slate-600',
}

export function MessageThread({ followUps, onSendReply }: Props) {
  const sorted = [...followUps].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  return (
    <div className="flex flex-col gap-3">
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <MessageSquare size={28} style={{ color: 'var(--brand-text-muted)' }} className="mb-2 opacity-30" />
          <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>No messages yet</p>
        </div>
      ) : (
        sorted.map((msg) => {
          const isOut = msg.direction === 'outbound'
          const ChannelIcon = CHANNEL_ICONS[msg.channel] ?? MessageSquare
          const statusCls = FOLLOW_UP_STATUS_COLORS[msg.status] ?? 'bg-slate-100 text-slate-600'

          return (
            <div key={msg.id} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] flex flex-col gap-1 ${isOut ? 'items-end' : 'items-start'}`}>
                <div
                  className="rounded-xl px-4 py-2.5 text-sm leading-relaxed"
                  style={
                    isOut
                      ? { backgroundColor: 'var(--brand-accent)', color: '#fff' }
                      : { backgroundColor: 'var(--brand-bg)', color: 'var(--brand-text-primary)', border: '1px solid var(--brand-border)' }
                  }
                >
                  {msg.message_body}
                </div>
                <div className={`flex items-center gap-1.5 text-[10px] ${isOut ? 'flex-row-reverse' : ''}`}>
                  <ChannelIcon size={10} className={CHANNEL_COLORS[msg.channel]} />
                  <span className={`px-1.5 py-0.5 rounded-full font-medium ${statusCls}`}>
                    {FOLLOW_UP_STATUS_LABELS[msg.status]}
                  </span>
                  {msg.ai_drafted && (
                    <span className="ai-badge !text-[9px] !px-1 !py-0">
                      <Sparkles size={7} className="inline mr-0.5" />AI
                    </span>
                  )}
                  <span style={{ color: 'var(--brand-text-muted)' }}>
                    {formatRelative(msg.sent_at ?? msg.created_at)}
                  </span>
                </div>
              </div>
            </div>
          )
        })
      )}

      <div className="pt-2">
        <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs" onClick={onSendReply}>
          <Mail size={12} />
          Send Follow-up
        </Button>
      </div>
    </div>
  )
}
