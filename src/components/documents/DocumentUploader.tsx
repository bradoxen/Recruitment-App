'use client'

import { useState, useRef } from 'react'
import { Upload, FileText, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DOCUMENT_TYPE_LABELS } from '@/lib/utils/constants'
import { uploadDocument, docNeedsExpiry } from '@/hooks/use-documents'
import type { DocumentType } from '@/lib/types/database'

const ACCEPTED_TYPES = '.pdf,.jpg,.jpeg,.png,.doc,.docx'
const MAX_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB

const DOCUMENT_TYPES = Object.entries(DOCUMENT_TYPE_LABELS)
  .filter(([value]) => value !== 'cv')
  .map(([value, label]) => ({ value: value as DocumentType, label }))

interface Props {
  candidateId: string
  agencyId: string
  recruiterId: string
  onUploadComplete: () => void
}

export function DocumentUploader({ candidateId, agencyId, recruiterId, onUploadComplete }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [docType, setDocType] = useState<DocumentType | ''>('')
  const [expiryDate, setExpiryDate] = useState('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileChange(selected: File | null) {
    if (!selected) return
    if (selected.size > MAX_SIZE_BYTES) {
      toast.error('File too large. Maximum size is 20 MB.')
      return
    }
    setFile(selected)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    handleFileChange(e.dataTransfer.files[0] ?? null)
  }

  async function handleUpload() {
    if (!file || !docType) {
      toast.error('Please select a file and document type.')
      return
    }
    setUploading(true)

    const { success, error } = await uploadDocument({
      candidateId,
      agencyId,
      recruiterId,
      file,
      documentType: docType,
      expiryDate: expiryDate || undefined,
    })

    if (success) {
      toast.success('Document uploaded successfully')
      setFile(null)
      setDocType('')
      setExpiryDate('')
      onUploadComplete()
    } else {
      toast.error(error ?? 'Upload failed. Please try again.')
    }
    setUploading(false)
  }

  const needsExpiry = docType ? docNeedsExpiry(docType) : false

  return (
    <div className="space-y-4 rounded-xl border p-4" style={{ borderColor: 'var(--brand-border)' }}>
      <h3 className="text-sm font-semibold" style={{ color: 'var(--brand-text-primary)' }}>Upload Document</h3>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className="rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors"
        style={{
          borderColor: dragging ? 'var(--brand-accent)' : 'var(--brand-border)',
          backgroundColor: dragging ? 'rgba(13,148,136,0.05)' : 'transparent',
        }}
      >
        {file ? (
          <div className="flex items-center justify-center gap-2">
            <FileText size={18} style={{ color: 'var(--brand-accent)' }} />
            <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{file.name}</span>
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null) }}
              className="ml-1 text-xs text-red-400 hover:text-red-600"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <>
            <Upload size={24} className="mx-auto mb-2 opacity-40" style={{ color: 'var(--brand-text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
              Drag & drop or <span style={{ color: 'var(--brand-accent)' }}>click to browse</span>
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
              PDF, JPG, PNG, DOC, DOCX — max 20 MB
            </p>
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
        />
      </div>

      {/* Document type */}
      <div className="space-y-1">
        <Label>Document Type <span className="text-red-500">*</span></Label>
        <Select value={docType} onValueChange={(v) => { if (v !== null) setDocType(v as DocumentType) }}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Select document type…" />
          </SelectTrigger>
          <SelectContent>
            {DOCUMENT_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Expiry date — only for types that expire */}
      {needsExpiry && (
        <div className="space-y-1">
          <Label htmlFor="expiry">Expiry Date</Label>
          <Input
            id="expiry"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            min={new Date().toISOString().slice(0, 10)}
            className="h-9"
          />
        </div>
      )}

      <Button
        onClick={handleUpload}
        disabled={!file || !docType || uploading}
        size="sm"
        className="gap-1.5 w-full"
      >
        {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
        {uploading ? 'Uploading…' : 'Upload Document'}
      </Button>
    </div>
  )
}
