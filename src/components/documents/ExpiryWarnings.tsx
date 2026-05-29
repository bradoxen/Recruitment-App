'use client'

import { AlertTriangle } from 'lucide-react'
import { differenceInDays } from 'date-fns'
import { DOCUMENT_TYPE_LABELS } from '@/lib/utils/constants'
import type { Document } from '@/lib/types/database'

interface Props {
  documents: Document[]
  compact?: boolean
}

export function ExpiryWarnings({ documents, compact = false }: Props) {
  const now = new Date()

  const warnings = documents
    .filter((d) => d.expiry_date)
    .map((d) => {
      const days = differenceInDays(new Date(d.expiry_date!), now)
      return { doc: d, days }
    })
    .filter(({ days }) => days <= 30)
    .sort((a, b) => a.days - b.days)

  if (warnings.length === 0) return null

  if (compact) {
    const expired = warnings.filter((w) => w.days < 0).length
    const soonCount = warnings.filter((w) => w.days >= 0 && w.days <= 7).length
    const warningCount = warnings.filter((w) => w.days > 7).length

    return (
      <div className="flex items-center gap-1.5 text-[10px]">
        <AlertTriangle size={10} style={{ color: expired > 0 ? 'var(--brand-danger)' : 'var(--brand-warning)' }} />
        <span style={{ color: expired > 0 ? 'var(--brand-danger)' : 'var(--brand-warning)' }}>
          {expired > 0 && `${expired} expired`}
          {expired > 0 && soonCount > 0 && ', '}
          {soonCount > 0 && `${soonCount} exp. soon`}
          {(expired > 0 || soonCount > 0) && warningCount > 0 && ', '}
          {warningCount > 0 && expired === 0 && soonCount === 0 && `${warningCount} expiring`}
        </span>
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      {warnings.map(({ doc, days }) => {
        const isExpired = days < 0
        const isSoon = days >= 0 && days <= 7

        return (
          <div
            key={doc.id}
            className="flex items-center gap-2 text-xs rounded-lg px-3 py-2"
            style={{
              backgroundColor: isExpired ? '#fef2f2' : isSoon ? '#fff7ed' : '#fffbeb',
              border: `1px solid ${isExpired ? '#fecaca' : isSoon ? '#fed7aa' : '#fde68a'}`,
            }}
          >
            <AlertTriangle
              size={12}
              style={{ color: isExpired ? 'var(--brand-danger)' : 'var(--brand-warning)', flexShrink: 0 }}
            />
            <span className="font-medium" style={{ color: 'var(--brand-text-primary)' }}>
              {DOCUMENT_TYPE_LABELS[doc.document_type] ?? doc.document_type}
            </span>
            <span style={{ color: 'var(--brand-text-muted)' }}>
              {isExpired
                ? `Expired ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`
                : days === 0
                ? 'Expires today'
                : `Expires in ${days} day${days !== 1 ? 's' : ''}`}
            </span>
          </div>
        )
      })}
    </div>
  )
}
