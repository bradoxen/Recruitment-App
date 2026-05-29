'use client'

import { useState, useEffect } from 'react'
import {
  ChevronRight,
  ChevronLeft,
  Loader2,
  Send,
  RotateCcw,
  FileText,
  Clock,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { createDynamicClient, createClient } from '@/lib/supabase/client'
import { CandidateSelector } from './CandidateSelector'
import { ReportPreview } from './ReportPreview'
import { ReportPDFGenerator, buildPDF } from './ReportPDFGenerator'
import { formatDate } from '@/lib/utils/formatters'
import type { ApplicationRow } from './CandidateSelector'
import type { CandidateProfile, ReportMeta } from './ReportPreview'
import type { PDFMeta } from './ReportPDFGenerator'
import type { ApplicationStatus, Candidate, Job, Client } from '@/lib/types/database'

const SHORTLIST_STATUSES: ApplicationStatus[] = [
  'shortlisted',
  'interview_scheduled',
  'interviewed',
  'submitted_to_client',
  'client_approved',
  'offered',
]

interface JobOption {
  id: string
  title: string
  clientName: string
  location: string
  vacancies: number
  clientId: string | null
  clientEmail: string | null
  clientContactName: string | null
}

interface HistoryRow {
  id: string
  created_at: string
  entity_id: string
  details: Record<string, unknown>
}

type Step = 1 | 2 | 3 | 4

interface Props {
  agencyId: string
  recruiterId: string
  agencyName: string
}

export function ShortlistBuilder({ agencyId, recruiterId, agencyName }: Props) {
  const [step, setStep] = useState<Step>(1)
  const [jobs, setJobs] = useState<JobOption[]>([])
  const [loadingJobs, setLoadingJobs] = useState(true)
  const [selectedJobId, setSelectedJobId] = useState('')
  const [selectedJob, setSelectedJob] = useState<JobOption | null>(null)
  const [applications, setApplications] = useState<ApplicationRow[]>([])
  const [loadingApps, setLoadingApps] = useState(false)
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([])
  const [generating, setGenerating] = useState(false)
  const [profiles, setProfiles] = useState<CandidateProfile[]>([])
  const [pdfStorageUrl, setPdfStorageUrl] = useState<string | null>(null)
  const [sendConfirmOpen, setSendConfirmOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [loadingHistory, setLoadingHistory] = useState(true)

  // Load open/on_hold jobs for this agency
  useEffect(() => {
    const supabase = createClient()
    setLoadingJobs(true)
    supabase
      .from('jobs')
      .select('id,title,location_city,location_country,vacancies,client_id,client:clients(company_name,primary_contact_email,primary_contact_name)')
      .eq('agency_id', agencyId)
      .in('status', ['open', 'on_hold'])
      .order('title')
      .then(({ data }) => {
        if (!data) return
        const rows = data as unknown as Array<Job & { client: Client | null }>
        setJobs(
          rows.map((j) => ({
            id: j.id,
            title: j.title,
            clientName: j.client?.company_name ?? 'No client',
            location:
              [j.location_city, j.location_country].filter(Boolean).join(', ') || '—',
            vacancies: j.vacancies,
            clientId: j.client_id,
            clientEmail: j.client?.primary_contact_email ?? null,
            clientContactName: j.client?.primary_contact_name ?? null,
          })),
        )
        setLoadingJobs(false)
      })
  }, [agencyId])

  // Load report history from audit_log
  useEffect(() => {
    const supabase = createDynamicClient()
    setLoadingHistory(true)
    supabase
      .from('audit_log')
      .select('id,created_at,entity_id,details')
      .eq('agency_id', agencyId)
      .eq('action', 'report_generated')
      .order('created_at', { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (data) setHistory(data as HistoryRow[])
        setLoadingHistory(false)
      })
  }, [agencyId])

  async function loadApplications(jobId: string) {
    setLoadingApps(true)
    setApplications([])
    setSelectedCandidateIds([])

    const supabase = createDynamicClient()
    const { data, error } = await supabase
      .from('applications')
      .select('id,status,candidate:candidates(*)')
      .eq('job_id', jobId)
      .eq('agency_id', agencyId)
      .in('status', SHORTLIST_STATUSES)

    if (!error && data) {
      setApplications(
        (data as unknown as Array<{ id: string; status: string; candidate: Candidate }>).map(
          (row) => ({
            id: row.id,
            status: row.status as ApplicationStatus,
            candidate: row.candidate,
          }),
        ),
      )
    }
    setLoadingApps(false)
  }

  function handleSelectJob(jobId: string) {
    if (!jobId) return
    setSelectedJobId(jobId)
    const job = jobs.find((j) => j.id === jobId) ?? null
    setSelectedJob(job)
    setProfiles([])
    setPdfStorageUrl(null)
    setStep(2)
    loadApplications(jobId)
  }

  async function handleGenerate() {
    if (selectedCandidateIds.length === 0) return
    setGenerating(true)
    setStep(3)

    try {
      const res = await fetch('/api/ai/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: selectedJobId,
          candidateIds: selectedCandidateIds,
          clientId: selectedJob?.clientId,
        }),
      })
      const data = await res.json()

      if (!res.ok || !data.success) {
        toast.error(data.error ?? 'Report generation failed')
        setStep(2)
        return
      }

      setProfiles(data.profiles as CandidateProfile[])
      setStep(4)
    } catch {
      toast.error('Failed to reach report service. Please try again.')
      setStep(2)
    } finally {
      setGenerating(false)
    }
  }

  async function handleRegenerateSingle(candidateId: string) {
    const res = await fetch('/api/ai/generate-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId: selectedJobId,
        candidateIds: [candidateId],
        clientId: selectedJob?.clientId,
      }),
    })
    const data = await res.json()
    if (res.ok && data.success && Array.isArray(data.profiles) && data.profiles[0]) {
      const refreshed = data.profiles[0] as CandidateProfile
      setProfiles((prev) =>
        prev.map((p) => (p.candidateId === candidateId ? refreshed : p)),
      )
    } else {
      throw new Error(data.error ?? 'Regeneration failed')
    }
  }

  async function handleSendToClient() {
    setSendConfirmOpen(false)
    setSending(true)

    if (!selectedJob?.clientEmail) {
      toast.error('No client email configured for this job. Add one in the Clients page first.')
      setSending(false)
      return
    }

    try {
      // Generate PDF and upload to get storage URL
      const pdfMeta: PDFMeta = {
        agencyName,
        jobTitle: selectedJob.title,
        clientName: selectedJob.clientName,
        jobId: selectedJobId,
        date: new Date().toISOString(),
      }
      const blob = await buildPDF(profiles, pdfMeta)

      let storageUrl = pdfStorageUrl ?? ''
      if (!storageUrl) {
        const supabaseStorage = createDynamicClient()
        const ts = Date.now()
        const path = `reports/${selectedJobId}/shortlist_${ts}.pdf`
        const { data: uploadData, error: uploadErr } = await supabaseStorage.storage
          .from('candidate-files')
          .upload(path, blob, { contentType: 'application/pdf', upsert: false })
        if (!uploadErr && uploadData) {
          const { data: urlData } = supabaseStorage.storage
            .from('candidate-files')
            .getPublicUrl(path)
          storageUrl = urlData.publicUrl
          setPdfStorageUrl(storageUrl)
        }
      }

      const supabase = createDynamicClient()

      // Update application statuses → submitted_to_client
      for (const candidateId of selectedCandidateIds) {
        const app = applications.find((a) => a.candidate.id === candidateId)
        if (!app || app.status === 'submitted_to_client') continue

        await supabase
          .from('applications')
          .update({
            status:             'submitted_to_client',
            status_changed_by:  recruiterId,
            status_changed_at:  new Date().toISOString(),
          })
          .eq('id', app.id)

        await supabase.from('audit_log').insert({
          agency_id:   agencyId,
          actor_type:  'recruiter',
          actor_id:    recruiterId,
          action:      'status_changed',
          entity_type: 'application',
          entity_id:   app.id,
          details:     { from: app.status, to: 'submitted_to_client', via: 'shortlist_report' },
        })
      }

      // Create follow_up record for client delivery (null candidate_id — client communication)
      await supabase.from('follow_ups').insert({
        agency_id:          agencyId,
        candidate_id:       null,
        channel:            'email',
        direction:          'outbound',
        message_body:       `Candidate shortlist for "${selectedJob.title}" has been sent to ${selectedJob.clientName}.`,
        triggered_by:       recruiterId,
        ai_drafted:         false,
        recruiter_approved: true,
        status:             'queued',
      })

      // Trigger n8n for actual email delivery (server-side)
      if (storageUrl) {
        await fetch('/api/reports/shortlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientEmail:      selectedJob.clientEmail,
            clientName:       selectedJob.clientContactName ?? selectedJob.clientName,
            jobTitle:         selectedJob.title,
            pdfUrl:           storageUrl,
            agencyName,
            agencyId,
          }),
        })
      }

      const recipient = selectedJob.clientContactName ?? selectedJob.clientName
      toast.success(`Shortlist sent to ${recipient}`)
    } catch (err) {
      console.error('[send-to-client]', err)
      toast.error('Something went wrong. Please try again.')
    }

    setSending(false)
  }

  function reset() {
    setStep(1)
    setSelectedJobId('')
    setSelectedJob(null)
    setApplications([])
    setSelectedCandidateIds([])
    setProfiles([])
    setPdfStorageUrl(null)
  }

  // ── Step indicator ───────────────────────────────────────────────────────────
  const STEPS = ['Select Job', 'Select Candidates', 'Preview Report']
  const currentStepLabel = step === 3 ? 1 : step - 1  // step 3 (loading) maps to step 2 visually

  const reportMeta: ReportMeta | null = selectedJob
    ? {
        agencyName,
        jobTitle:   selectedJob.title,
        clientName: selectedJob.clientName,
        date:       new Date().toISOString(),
      }
    : null

  const pdfMeta: PDFMeta | null = selectedJob
    ? {
        agencyName,
        jobTitle:   selectedJob.title,
        clientName: selectedJob.clientName,
        jobId:      selectedJobId,
        date:       new Date().toISOString(),
      }
    : null

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      {step !== 4 && (
        <div className="flex items-center gap-2">
          {STEPS.map((label, i) => {
            const stepNum = i + 1
            const active = step === stepNum || (step === 3 && stepNum === 2)
            const done = step > stepNum || (step === 3 && stepNum < 2)
            return (
              <div key={label} className="flex items-center gap-2">
                {i > 0 && (
                  <div
                    className="w-8 h-px"
                    style={{ background: done ? 'var(--brand-accent)' : 'var(--brand-border)' }}
                  />
                )}
                <div className="flex items-center gap-1.5">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                      active
                        ? 'text-white'
                        : done
                        ? 'text-white'
                        : 'text-slate-400 bg-slate-100'
                    }`}
                    style={
                      active
                        ? { background: 'var(--brand-accent)' }
                        : done
                        ? { background: 'var(--brand-accent)', opacity: 0.5 }
                        : undefined
                    }
                  >
                    {stepNum}
                  </div>
                  <span
                    className="text-xs font-medium hidden sm:block"
                    style={{ color: active ? 'var(--brand-accent)' : 'var(--brand-text-muted)' }}
                  >
                    {label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Step 1: Job Selection ────────────────────────────────────────────── */}
      {step === 1 && (
        <div
          className="rounded-xl border p-6 bg-white space-y-4"
          style={{ borderColor: 'var(--brand-border)' }}
        >
          <div>
            <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--brand-text-primary)' }}>
              Select a Job
            </h2>
            <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
              Choose an open role to build a candidate shortlist report for.
            </p>
          </div>

          {loadingJobs ? (
            <div className="flex items-center gap-2 py-4" style={{ color: 'var(--brand-text-muted)' }}>
              <Loader2 size={16} className="animate-spin" />
              <span className="text-sm">Loading jobs…</span>
            </div>
          ) : jobs.length === 0 ? (
            <p className="text-sm py-4" style={{ color: 'var(--brand-text-muted)' }}>
              No open jobs found. Create a job first.
            </p>
          ) : (
            <Select value={selectedJobId} onValueChange={(v) => { if (v) handleSelectJob(v) }}>
              <SelectTrigger className="w-full max-w-sm">
                <SelectValue placeholder="Select a job…" />
              </SelectTrigger>
              <SelectContent>
                {jobs.map((j) => (
                  <SelectItem key={j.id} value={j.id}>
                    {j.title}
                    {j.clientName !== 'No client' ? ` — ${j.clientName}` : ''}
                    {j.location !== '—' ? ` (${j.location})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {/* ── Step 2: Candidate Selection ─────────────────────────────────────── */}
      {step === 2 && selectedJob && (
        <div className="space-y-4">
          {/* Job summary card */}
          <div
            className="rounded-xl border p-4 bg-white flex items-start justify-between gap-4"
            style={{ borderColor: 'var(--brand-border)' }}
          >
            <div>
              <h2 className="text-base font-semibold" style={{ color: 'var(--brand-text-primary)' }}>
                {selectedJob.title}
              </h2>
              <div className="flex flex-wrap gap-3 text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
                <span>Client: <strong style={{ color: 'var(--brand-text-primary)' }}>{selectedJob.clientName}</strong></span>
                {selectedJob.location !== '—' && <span>📍 {selectedJob.location}</span>}
                <span>{selectedJob.vacancies} vacanc{selectedJob.vacancies === 1 ? 'y' : 'ies'}</span>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="text-xs gap-1 shrink-0" onClick={reset}>
              <ChevronLeft size={12} />
              Change job
            </Button>
          </div>

          {/* Candidate checklist */}
          <div
            className="rounded-xl border p-6 bg-white"
            style={{ borderColor: 'var(--brand-border)' }}
          >
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--brand-text-primary)' }}>
              Select Candidates
            </h3>
            {loadingApps ? (
              <div className="flex items-center gap-2 py-6" style={{ color: 'var(--brand-text-muted)' }}>
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Loading candidates…</span>
              </div>
            ) : (
              <CandidateSelector
                rows={applications}
                selectedIds={selectedCandidateIds}
                onChange={setSelectedCandidateIds}
              />
            )}
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleGenerate}
              disabled={selectedCandidateIds.length === 0 || generating}
              className="gap-1.5"
            >
              Generate Report
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Generating (loading) ─────────────────────────────────────── */}
      {step === 3 && (
        <div
          className="rounded-xl border p-12 bg-white text-center"
          style={{ borderColor: 'var(--brand-border)' }}
        >
          <Loader2
            size={36}
            className="animate-spin mx-auto mb-4"
            style={{ color: 'var(--brand-accent)' }}
          />
          <p className="text-base font-medium mb-1" style={{ color: 'var(--brand-text-primary)' }}>
            Generating professional profiles…
          </p>
          <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
            GPT-4o is writing client-facing profiles for {selectedCandidateIds.length} candidate
            {selectedCandidateIds.length !== 1 ? 's' : ''}. This takes 10–30 seconds.
          </p>
        </div>
      )}

      {/* ── Step 4: Preview + Actions ─────────────────────────────────────────── */}
      {step === 4 && reportMeta && pdfMeta && (
        <div className="space-y-4">
          {/* Action bar */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-xs"
                onClick={() => setStep(2)}
              >
                <ChevronLeft size={13} />
                Back
              </Button>
              <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                {selectedJob?.title} — {profiles.length} candidate
                {profiles.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <ReportPDFGenerator
                profiles={profiles}
                meta={pdfMeta}
                onGenerated={(url) => setPdfStorageUrl(url)}
              />

              {selectedJob?.clientEmail ? (
                <Button
                  onClick={() => setSendConfirmOpen(true)}
                  disabled={sending}
                  className="gap-1.5"
                >
                  {sending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  {sending ? 'Sending…' : 'Send to Client'}
                </Button>
              ) : (
                <Button disabled title="No client email on file" className="gap-1.5 opacity-50">
                  <Send size={14} />
                  Send to Client
                </Button>
              )}

              <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={reset}>
                <RotateCcw size={12} />
                Start Over
              </Button>
            </div>
          </div>

          {!selectedJob?.clientEmail && (
            <p className="text-xs px-1" style={{ color: 'var(--brand-text-muted)' }}>
              No client email on file — add one in the Clients page to enable Send to Client.
            </p>
          )}

          {/* Report preview */}
          <ReportPreview
            profiles={profiles}
            meta={reportMeta}
            onChange={setProfiles}
            onRegenerate={handleRegenerateSingle}
          />
        </div>
      )}

      {/* ── Report history ────────────────────────────────────────────────────── */}
      {step === 1 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--brand-text-primary)' }}>
            Recent Reports
          </h2>
          {loadingHistory ? (
            <div className="flex items-center gap-2" style={{ color: 'var(--brand-text-muted)' }}>
              <Loader2 size={14} className="animate-spin" />
              <span className="text-xs">Loading…</span>
            </div>
          ) : history.length === 0 ? (
            <div
              className="rounded-lg border py-8 text-center"
              style={{ borderColor: 'var(--brand-border)' }}
            >
              <FileText
                size={32}
                className="mx-auto mb-2"
                style={{ color: 'var(--brand-text-muted)', opacity: 0.4 }}
              />
              <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                No reports generated yet.
              </p>
            </div>
          ) : (
            <div
              className="rounded-xl border overflow-hidden"
              style={{ borderColor: 'var(--brand-border)' }}
            >
              {history.map((row) => {
                const job = jobs.find((j) => j.id === row.entity_id)
                const count = (row.details.profiles_count as number) ?? 0
                return (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 border-b last:border-b-0 hover:bg-slate-50 transition-colors"
                    style={{ borderColor: 'var(--brand-border)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText size={15} style={{ color: 'var(--brand-text-muted)', flexShrink: 0 }} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--brand-text-primary)' }}>
                          {job?.title ?? 'Unknown job'}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                          {job?.clientName}{' '}
                          · {count} candidate{count !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                      <Clock size={12} />
                      {formatDate(row.created_at)}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Send to Client confirmation dialog ────────────────────────────────── */}
      <AlertDialog open={sendConfirmOpen} onOpenChange={setSendConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send shortlist to client?</AlertDialogTitle>
            <AlertDialogDescription>
              This will email the PDF report to{' '}
              <strong>
                {selectedJob?.clientContactName ?? selectedJob?.clientName}
              </strong>{' '}
              at <strong>{selectedJob?.clientEmail}</strong> and mark{' '}
              {selectedCandidateIds.length} candidate
              {selectedCandidateIds.length !== 1 ? 's' : ''} as{' '}
              <em>Submitted to Client</em> in the pipeline.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSendConfirmOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleSendToClient}>
              Send Shortlist
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
