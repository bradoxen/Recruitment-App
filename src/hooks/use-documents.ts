'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient, createDynamicClient } from '@/lib/supabase/client'
import type { Document, DocumentType } from '@/lib/types/database'

const EXPIRY_TYPES: DocumentType[] = [
  'passport', 'visa', 'medical', 'certification', 'police_clearance',
  'work_permit', 'driving_license', 'safety_card',
]

export function useDocuments(candidateId: string) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!candidateId) return
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('documents')
      .select('*')
      .eq('candidate_id', candidateId)
      .order('uploaded_at', { ascending: false })
    setDocuments((data ?? []) as Document[])
    setLoading(false)
  }, [candidateId])

  useEffect(() => { fetch() }, [fetch])

  return { documents, loading, refetch: fetch }
}

export async function uploadDocument({
  candidateId,
  agencyId,
  recruiterId,
  file,
  documentType,
  expiryDate,
}: {
  candidateId: string
  agencyId: string
  recruiterId: string
  file: File
  documentType: DocumentType
  expiryDate?: string
}): Promise<{ success: boolean; error?: string }> {
  const supabase = createDynamicClient()
  const timestamp = Date.now()
  const ext = file.name.split('.').pop() ?? 'pdf'
  const path = `${candidateId}/docs/${documentType}_${timestamp}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('candidate-files')
    .upload(path, file, { upsert: false })

  if (uploadError) return { success: false, error: uploadError.message }

  const { data: urlData } = supabase.storage.from('candidate-files').getPublicUrl(path)

  const { error: dbError } = await supabase.from('documents').insert({
    agency_id:           agencyId,
    candidate_id:        candidateId,
    document_type:       documentType,
    file_url:            urlData.publicUrl,
    file_name:           file.name,
    file_size:           file.size,
    mime_type:           file.type,
    uploaded_at:         new Date().toISOString(),
    expiry_date:         expiryDate ?? null,
    verification_status: 'unverified',
  })

  if (dbError) return { success: false, error: dbError.message }

  await supabase.from('audit_log').insert({
    agency_id:   agencyId,
    actor_type:  'recruiter',
    actor_id:    recruiterId,
    action:      'document_uploaded',
    entity_type: 'document',
    entity_id:   candidateId,
    details:     { document_type: documentType, file_name: file.name },
  })

  return { success: true }
}

export async function verifyDocument({
  documentId,
  agencyId,
  recruiterId,
}: {
  documentId: string
  agencyId: string
  recruiterId: string
}): Promise<{ success: boolean; error?: string }> {
  const supabase = createDynamicClient()
  const { error } = await supabase
    .from('documents')
    .update({
      verification_status: 'verified',
      verified_by:         recruiterId,
      verified_at:         new Date().toISOString(),
    })
    .eq('id', documentId)

  if (error) return { success: false, error: error.message }

  await supabase.from('audit_log').insert({
    agency_id:   agencyId,
    actor_type:  'recruiter',
    actor_id:    recruiterId,
    action:      'document_verified',
    entity_type: 'document',
    entity_id:   documentId,
    details:     {},
  })

  return { success: true }
}

export async function rejectDocument({
  documentId,
  agencyId,
  recruiterId,
  reason,
}: {
  documentId: string
  agencyId: string
  recruiterId: string
  reason?: string
}): Promise<{ success: boolean; error?: string }> {
  const supabase = createDynamicClient()
  const { error } = await supabase
    .from('documents')
    .update({
      verification_status: 'rejected',
      verified_by:         recruiterId,
      verified_at:         new Date().toISOString(),
      notes:               reason ?? null,
    })
    .eq('id', documentId)

  if (error) return { success: false, error: error.message }

  await supabase.from('audit_log').insert({
    agency_id:   agencyId,
    actor_type:  'recruiter',
    actor_id:    recruiterId,
    action:      'document_rejected',
    entity_type: 'document',
    entity_id:   documentId,
    details:     { reason: reason ?? null },
  })

  return { success: true }
}

export function docNeedsExpiry(type: DocumentType): boolean {
  return EXPIRY_TYPES.includes(type)
}

export function getExpiryStatus(expiryDate: string | null): 'expired' | 'expiring_soon' | 'expiring_warning' | 'ok' | 'none' {
  if (!expiryDate) return 'none'
  const now = new Date()
  const expiry = new Date(expiryDate)
  const daysUntil = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (daysUntil < 0) return 'expired'
  if (daysUntil <= 7) return 'expiring_soon'
  if (daysUntil <= 30) return 'expiring_warning'
  return 'ok'
}
