import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { AuditLog } from '@/lib/types/database'
import {
  UserPlus,
  FileText,
  Mail,
  CalendarDays,
  ArrowRightLeft,
  Bot,
  User,
} from 'lucide-react'

interface RecentActivityProps {
  entries: AuditLog[]
}

function getActionIcon(action: string, actorType: string) {
  if (actorType === 'ai') return Bot
  if (action.includes('candidate')) return UserPlus
  if (action.includes('cv') || action.includes('parsed')) return FileText
  if (action.includes('message') || action.includes('follow_up')) return Mail
  if (action.includes('interview')) return CalendarDays
  if (action.includes('status')) return ArrowRightLeft
  return User
}

function getActionLabel(entry: AuditLog): string {
  const map: Record<string, string> = {
    candidate_created: 'New candidate added',
    cv_parsed: 'CV parsed by AI',
    summary_generated: 'AI summary generated',
    status_changed: 'Application status updated',
    message_sent: 'Message sent',
    follow_up_sent: 'Follow-up sent',
    interview_scheduled: 'Interview scheduled',
    document_uploaded: 'Document uploaded',
    document_verified: 'Document verified',
    match_generated: 'AI match analysis run',
  }
  return map[entry.action] ?? entry.action.replace(/_/g, ' ')
}

export function RecentActivity({ entries }: RecentActivityProps) {
  if (entries.length === 0) {
    return (
      <Card className="border" style={{ borderColor: 'var(--brand-border)' }}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8" style={{ color: 'var(--brand-text-muted)' }}>
            <p className="text-sm">No activity yet</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border" style={{ borderColor: 'var(--brand-border)' }}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y" style={{ borderColor: 'var(--brand-border)' }}>
          {entries.map((entry) => {
            const Icon = getActionIcon(entry.action, entry.actor_type)
            const isAI = entry.actor_type === 'ai'
            return (
              <div key={entry.id} className="flex items-start gap-3 px-6 py-3">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{
                    backgroundColor: isAI
                      ? 'rgba(13,148,136,0.12)'
                      : 'rgba(26,31,54,0.08)',
                  }}
                >
                  <Icon
                    size={14}
                    style={{ color: isAI ? 'var(--brand-accent)' : 'var(--brand-text-muted)' }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>
                    {getActionLabel(entry)}
                    {isAI && (
                      <span className="ai-badge ml-1.5">AI</span>
                    )}
                  </p>
                  <p className="text-xs mt-0.5 capitalize" style={{ color: 'var(--brand-text-muted)' }}>
                    {entry.entity_type} ·{' '}
                    {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
      <div className="px-6 py-3 border-t" style={{ borderColor: 'var(--brand-border)' }}>
        <Link href="/audit" className="text-xs font-medium hover:underline" style={{ color: 'var(--brand-accent)' }}>
          View full audit log →
        </Link>
      </div>
    </Card>
  )
}
