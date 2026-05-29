'use client'

import { CheckCircle2, XCircle, AlertTriangle, Clock, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DOCUMENT_TYPE_LABELS, DOC_VERIFICATION_COLORS, DOC_VERIFICATION_LABELS } from '@/lib/utils/constants'
import { formatDate } from '@/lib/utils/formatters'
import { getExpiryStatus, verifyDocument, rejectDocument } from '@/hooks/use-documents'
import { toast } from 'sonner'
import type { Document, DocumentType } from '@/lib/types/database'

interface Props {
  requiredTypes: DocumentType[]
  documents: Document[]
  agencyId: string
  recruiterId: string
  onRefresh: () => void
}

export function DocumentChecklist({ requiredTypes, documents, agencyId, recruiterId, onRefresh }: Props) {
  if (requiredTypes.length === 0) {
    return (
      <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
        No documents required by active job applications.
      </p>
    )
  }

  async function handleVerify(doc: Document) {
    const { success, error } = await verifyDocument({ documentId: doc.id, agencyId, recruiterId })
    if (success) { toast.success('Document verified'); onRefresh() }
    else toast.error(error ?? 'Verification failed')
  }

  async function handleReject(doc: Document) {
    const reason = window.prompt('Reason for rejection (optional):')
    if (reason === null) return // cancelled
    const { success, error } = await rejectDocument({ documentId: doc.id, agencyId, recruiterId, reason })
    if (success) { toast.success('Document rejected'); onRefresh() }
    else toast.error(error ?? 'Failed to reject')
  }

  return (
    <div className="space-y-2">
      {requiredTypes.map((type) => {
        const uploaded = documents
          .filter((d) => d.document_type === type)
          .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime())
        const latest = uploaded[0] ?? null
        const expiryStatus = latest ? getExpiryStatus(latest.expiry_date) : 'none'

        const isExpired = expiryStatus === 'expired' || latest?.verification_status === 'expired'
        const isMissing = !latest
        const isExpiringSoon = expiryStatus === 'expiring_soon'
        const isExpiringWarning = expiryStatus === 'expiring_warning'

        return (
          <div
            key={type}
            className="flex items-center gap-3 rounded-lg px-4 py-3 border"
            style={{
              borderColor: isMissing ? '#fecaca' : isExpired ? '#fecaca' : isExpiringSoon ? '#fed7aa' : 'var(--brand-border)',
              backgroundColor: isMissing ? '#fff5f5' : isExpired ? '#fff5f5' : isExpiringSoon ? '#fffbeb' : 'transparent',
            }}
          >
            {/* Status icon */}
            <div className="flex-shrink-0">
              {isMissing && <XCircle size={16} className="text-red-400" />}
              {!isMissing && isExpired && <XCircle size={16} className="text-red-400" />}
              {!isMissing && !isExpired && isExpiringSoon && <AlertTriangle size={16} className="text-amber-500" />}
              {!isMissing && !isExpired && isExpiringWarning && <AlertTriangle size={16} className="text-yellow-500" />}
              {!isMissing && !isExpired && !isExpiringSoon && !isExpiringWarning && <CheckCircle2 size={16} className="text-green-500" />}
            </div>

            {/* Doc type */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                {DOCUMENT_TYPE_LABELS[type] ?? type}
              </p>
              {latest && (
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                    {latest.file_name ?? 'Uploaded'}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                    · {formatDate(latest.uploaded_at)}
                  </span>
                  {latest.expiry_date && (
                    <span className="text-xs" style={{ color: isExpired || isExpiringSoon ? 'var(--brand-danger)' : 'var(--brand-text-muted)' }}>
                      · Expires {formatDate(latest.expiry_date)}
                    </span>
                  )}
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${DOC_VERIFICATION_COLORS[latest.verification_status]}`}>
                    {DOC_VERIFICATION_LABELS[latest.verification_status]}
                  </span>
                </div>
              )}
              {isMissing && (
                <p className="text-xs text-red-500 mt-0.5">Missing — upload required</p>
              )}
            </div>

            {/* Actions */}
            {latest && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <a href={latest.file_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="ghost" size="sm" className="h-7 px-2">
                    <ExternalLink size={12} />
                  </Button>
                </a>
                {latest.verification_status === 'unverified' && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-xs text-green-700 border-green-300 hover:bg-green-50"
                      onClick={() => handleVerify(latest)}
                    >
                      Verify
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-xs text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => handleReject(latest)}
                    >
                      Reject
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function DocStatusIcon({ status }: { status: 'complete' | 'partial' | 'missing' | 'expired' }) {
  if (status === 'complete') return <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-500" title="All documents complete" />
  if (status === 'partial') return <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400" title="Some documents missing" />
  if (status === 'expired') return <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500" title="Documents expired" />
  return <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-400" title="Critical documents missing" />
}

export function getDocStatus(required: DocumentType[], uploaded: Document[]): 'complete' | 'partial' | 'missing' | 'expired' {
  if (required.length === 0) return 'complete'

  const hasExpired = uploaded.some((d) => {
    const s = getExpiryStatus(d.expiry_date)
    return s === 'expired' || d.verification_status === 'expired'
  })
  if (hasExpired) return 'expired'

  const uploadedTypes = new Set(uploaded.map((d) => d.document_type))
  const allPresent = required.every((t) => uploadedTypes.has(t))
  if (allPresent) return 'complete'

  const somePresent = required.some((t) => uploadedTypes.has(t))
  return somePresent ? 'partial' : 'missing'
}

// Not available without clock
export function useDocsCompleteness(required: DocumentType[], uploaded: Document[]) {
  const status = getDocStatus(required, uploaded)
  const uploadedTypes = new Set(uploaded.map((d) => d.document_type))
  const presentCount = required.filter((t) => uploadedTypes.has(t)).length
  const expiringCount = uploaded.filter((d) => {
    const s = getExpiryStatus(d.expiry_date)
    return s === 'expiring_soon' || s === 'expiring_warning'
  }).length

  return { status, presentCount, totalRequired: required.length, expiringCount }
}
