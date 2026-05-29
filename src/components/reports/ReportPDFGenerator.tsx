'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { createDynamicClient } from '@/lib/supabase/client'
import type { CandidateProfile } from './ReportPreview'

export interface PDFMeta {
  agencyName: string
  jobTitle: string
  clientName: string
  jobId: string
  date: string
}

interface Props {
  profiles: CandidateProfile[]
  meta: PDFMeta
  onGenerated?: (storageUrl: string, blob: Blob) => void
  disabled?: boolean
}

async function buildPDF(profiles: CandidateProfile[], meta: PDFMeta): Promise<Blob> {
  // Dynamic import keeps jsPDF out of the SSR bundle
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jsPDFModule = await import('jspdf') as any
  const jsPDF = jsPDFModule.default ?? jsPDFModule.jsPDF

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const PW = 210      // page width mm
  const PH = 297      // page height mm
  const MG = 20       // margin mm
  const CW = PW - MG * 2  // content width
  const FY = PH - 10      // footer baseline

  let y = MG

  function newPage() {
    doc.addPage()
    y = MG
  }

  // Ensure at least `needed` mm remain before footer
  function guard(needed: number) {
    if (y + needed > FY - 5) newPage()
  }

  // ── Agency + title header ───────────────────────────────────────────────────
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(26, 31, 54)
  doc.text(meta.agencyName, MG, y)
  y += 8

  doc.setFontSize(20)
  doc.text('Candidate Shortlist', MG, y)
  y += 9

  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 116, 139)
  doc.text(meta.jobTitle, MG, y)
  y += 5

  doc.text(`Client: ${meta.clientName}`, MG, y)
  y += 5

  const dateStr = new Date(meta.date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  doc.text(`Date: ${dateStr}`, MG, y)
  y += 7

  doc.setDrawColor(226, 232, 240)
  doc.line(MG, y, PW - MG, y)
  y += 8

  // ── Candidate sections ──────────────────────────────────────────────────────
  for (let ci = 0; ci < profiles.length; ci++) {
    const p = profiles[ci]

    guard(20)

    // Candidate name
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(26, 31, 54)
    doc.text(`${ci + 1}.  ${p.candidateName}`, MG, y)
    y += 7

    // Profile summary
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(51, 65, 85)
    const summaryLines: string[] = doc.splitTextToSize(p.profileSummary || '—', CW)
    for (let li = 0; li < summaryLines.length; li++) {
      guard(6)
      doc.text(summaryLines[li], MG, y)
      y += 5
    }
    y += 2

    // Relevant qualifications
    guard(10)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(26, 31, 54)
    doc.text('Relevant Qualifications:', MG, y)
    y += 5

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(51, 65, 85)
    const quals = p.relevantQualifications ?? []
    for (let qi = 0; qi < quals.length; qi++) {
      const qualLines: string[] = doc.splitTextToSize(`•  ${quals[qi]}`, CW - 4)
      for (let li = 0; li < qualLines.length; li++) {
        guard(6)
        doc.text(qualLines[li], MG + 3, y)
        y += 5
      }
    }
    y += 2

    // Languages & certifications
    guard(10)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(26, 31, 54)
    doc.text('Languages & Certifications:', MG, y)
    y += 5
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(51, 65, 85)
    const langLines: string[] = doc.splitTextToSize(p.languagesAndCerts || 'Not specified', CW)
    for (let li = 0; li < langLines.length; li++) {
      guard(6)
      doc.text(langLines[li], MG, y)
      y += 5
    }
    y += 2

    // Availability & salary
    guard(10)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(26, 31, 54)
    doc.text('Availability & Salary:', MG, y)
    y += 5
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(51, 65, 85)
    const availLines: string[] = doc.splitTextToSize(p.availability || 'Not specified', CW)
    for (let li = 0; li < availLines.length; li++) {
      guard(6)
      doc.text(availLines[li], MG, y)
      y += 5
    }

    // Separator between candidates
    if (ci < profiles.length - 1) {
      y += 4
      guard(8)
      doc.setDrawColor(226, 232, 240)
      doc.line(MG, y, PW - MG, y)
      y += 8
    }
  }

  // ── Page footers ────────────────────────────────────────────────────────────
  const total: number = doc.getNumberOfPages()
  for (let pg = 1; pg <= total; pg++) {
    doc.setPage(pg)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(148, 163, 184)
    doc.text(
      `Prepared by ${meta.agencyName} — Confidential — Page ${pg} of ${total}`,
      PW / 2,
      FY,
      { align: 'center' },
    )
  }

  return doc.output('blob') as Blob
}

export function ReportPDFGenerator({ profiles, meta, onGenerated, disabled }: Props) {
  const [generating, setGenerating] = useState(false)

  async function handleDownload() {
    setGenerating(true)
    try {
      const blob = await buildPDF(profiles, meta)

      // Upload to Supabase Storage so a URL exists for sending to client
      let storageUrl = ''
      try {
        const supabase = createDynamicClient()
        const ts = Date.now()
        const path = `reports/${meta.jobId}/shortlist_${ts}.pdf`
        const { data: uploadData, error: uploadErr } = await supabase.storage
          .from('candidate-files')
          .upload(path, blob, { contentType: 'application/pdf', upsert: false })

        if (!uploadErr && uploadData) {
          const { data: urlData } = supabase.storage
            .from('candidate-files')
            .getPublicUrl(path)
          storageUrl = urlData.publicUrl
        }
      } catch {
        // Storage upload failure is non-fatal — local download still works
      }

      // Trigger browser download
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Shortlist_${meta.jobTitle.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success('PDF downloaded')
      onGenerated?.(storageUrl, blob)
    } catch (err) {
      console.error('[pdf-generate]', err)
      toast.error('Failed to generate PDF. Please try again.')
    }
    setGenerating(false)
  }

  return (
    <Button
      onClick={handleDownload}
      disabled={generating || disabled || profiles.length === 0}
      variant="outline"
      className="gap-1.5"
    >
      {generating ? (
        <Loader2 size={14} className="animate-spin" />
      ) : (
        <Download size={14} />
      )}
      {generating ? 'Generating PDF…' : 'Download PDF'}
    </Button>
  )
}

export { buildPDF }
