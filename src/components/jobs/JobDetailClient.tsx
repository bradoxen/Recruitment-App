'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, MapPin, Users, Calendar, DollarSign,
  Sparkles, Loader2, CheckCircle2, AlertCircle, Clock, Briefcase,
} from 'lucide-react'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { JobStatusBadge, JobPriorityBadge } from './JobBadges'
import { CreateJobModal } from './CreateJobModal'
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_COLORS,
  DOCUMENT_TYPE_LABELS,
} from '@/lib/utils/constants'
import { formatDate, formatRelative, formatSalary } from '@/lib/utils/formatters'
import { createDynamicClient } from '@/lib/supabase/client'
import type { Job, Application, AuditLog, Client, Recruiter } from '@/lib/types/database'

interface CandidateMatchResult {
  candidateId: string
  candidateName: string
  jobId: string
  jobTitle: string
  alignmentPoints: string[]
  gaps: string[]
  clarifyingQuestions: string[]
  notes: string
  error?: string
}

interface Props {
  job: Job
  applications: Application[]
  timeline: AuditLog[]
  recruiterId: string
  agencyId: string
  initialTab: string
}

const CONTRACT_LABELS: Record<string, string> = {
  permanent: 'Permanent', contract: 'Contract', temporary: 'Temporary', part_time: 'Part-time',
}

export function JobDetailClient({
  job,
  applications,
  timeline,
  recruiterId,
  agencyId,
  initialTab,
}: Props) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [matchOpen, setMatchOpen] = useState(false)
  const [matchLoading, setMatchLoading] = useState(false)
  const [matchResults, setMatchResults] = useState<CandidateMatchResult[] | null>(null)
  const [applyingId, setApplyingId] = useState<string | null>(null)
  const [appliedIds, setAppliedIds] = useState<Set<string>>(
    new Set(applications.map((a) => a.candidate_id))
  )

  const client = job.client as Client | undefined
  const assignedRecruiter = job.assigned_recruiter as Recruiter | undefined

  async function handleFindMatchingCandidates() {
    setMatchOpen(true)
    setMatchLoading(true)
    setMatchResults(null)

    try {
      const supabase = createDynamicClient()
      const { data: candidates, error } = await supabase
        .from('candidates')
        .select('id')
        .eq('agency_id', agencyId)
        .eq('current_status', 'active')
        .limit(25)

      if (error) throw new Error(error.message)
      const candidateRows = (candidates ?? []) as { id: string }[]

      if (candidateRows.length === 0) {
        toast.info('No active candidates to match against')
        setMatchOpen(false)
        setMatchLoading(false)
        return
      }

      const res = await fetch('/api/ai/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: job.id, candidateIds: candidateRows.map((c) => c.id) }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Match analysis failed')
      setMatchResults(json.results ?? [])
    } catch {
      toast.error('Something went wrong. Please try again.')
      setMatchOpen(false)
    } finally {
      setMatchLoading(false)
    }
  }

  async function handleApplyCandidate(result: CandidateMatchResult) {
    setApplyingId(result.candidateId)
    const supabase = createDynamicClient()
    try {
      const { error } = await supabase.from('applications').insert({
        agency_id:               agencyId,
        candidate_id:            result.candidateId,
        job_id:                  job.id,
        status:                  'applied',
        status_changed_by:       recruiterId,
        status_changed_at:       new Date().toISOString(),
        is_ai_suggested:         true,
        recruiter_confirmed:     true,
        ai_match_explanation:    result.notes,
        ai_suggested_strengths:  result.alignmentPoints,
        ai_suggested_gaps:       result.gaps,
        ai_clarifying_questions: result.clarifyingQuestions,
      })
      if (error) throw new Error(error.message)

      await supabase.from('audit_log').insert({
        agency_id:   agencyId,
        actor_type:  'recruiter',
        actor_id:    recruiterId,
        action:      'application_created',
        entity_type: 'application',
        entity_id:   result.candidateId,
        details:     { job_id: job.id, via: 'ai_match', candidate_name: result.candidateName },
      })

      setAppliedIds((prev) => new Set(Array.from(prev).concat(result.candidateId)))
      toast.success(`${result.candidateName} applied to ${job.title}`)
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setApplyingId(null)
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Link href="/jobs" className="flex items-center gap-1.5 text-sm hover:underline" style={{ color: 'var(--brand-text-muted)' }}>
          <ArrowLeft size={14} /> Jobs
        </Link>
        <span style={{ color: 'var(--brand-text-muted)' }}>/</span>
        <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{job.title}</span>
      </div>

      {/* Header card */}
      <Card className="p-5 border" style={{ borderColor: 'var(--brand-border)' }}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>{job.title}</h1>
            <div className="flex items-center flex-wrap gap-3 mt-1">
              {client && (
                <Link href={`/clients/${client.id}`} className="text-sm hover:underline" style={{ color: 'var(--brand-accent)' }}>
                  {client.company_name}
                </Link>
              )}
              {(job.location_city || job.location_country) && (
                <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                  <MapPin size={13} />
                  {[job.location_city, job.location_country].filter(Boolean).join(', ')}
                </span>
              )}
              {job.role_category && (
                <span className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>{job.role_category}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <JobStatusBadge status={job.status} />
            <JobPriorityBadge priority={job.priority} />
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 h-8 text-xs"
              onClick={handleFindMatchingCandidates}
              disabled={matchLoading}
            >
              {matchLoading
                ? <Loader2 size={12} className="animate-spin" />
                : <Sparkles size={12} style={{ color: 'var(--brand-accent)' }} />
              }
              Find Matching Candidates
            </Button>
            <CreateJobModal
              agencyId={agencyId}
              recruiterId={recruiterId}
              initialData={job}
              onCreated={() => window.location.reload()}
            >
              <Button variant="outline" size="sm" className="h-8 text-xs">Edit Job</Button>
            </CreateJobModal>
          </div>
        </div>

        {/* Key metrics row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t" style={{ borderColor: 'var(--brand-border)' }}>
          <Metric icon={Users} label="Vacancies" value={String(job.vacancies)} />
          <Metric icon={Briefcase} label="Contract" value={CONTRACT_LABELS[job.contract_type] ?? job.contract_type} />
          {(job.salary_min || job.salary_max) && (
            <Metric
              icon={DollarSign}
              label="Salary"
              value={`${formatSalary(job.salary_min, job.salary_currency)} – ${formatSalary(job.salary_max, job.salary_currency)}`}
            />
          )}
          {job.deadline_date && (
            <Metric icon={Calendar} label="Deadline" value={formatDate(job.deadline_date)} />
          )}
        </div>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList variant="line" className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-0">
          {[
            { value: 'details',      label: 'Details' },
            { value: 'applications', label: `Applications (${applications.length})` },
            { value: 'timeline',     label: 'Timeline' },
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

        {/* DETAILS TAB */}
        <TabsContent value="details" className="mt-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Requirements */}
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Requirements</h3>
              <dl className="space-y-2 text-sm">
                <DetailRow label="Min Experience" value={job.min_experience_years != null ? `${job.min_experience_years} years` : null} />
                <DetailRow label="Contract" value={CONTRACT_LABELS[job.contract_type]} />
                <DetailRow label="Assigned To" value={assignedRecruiter?.full_name} />
              </dl>

              {job.required_skills.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--brand-text-muted)' }}>Required Skills</p>
                  <div className="flex flex-wrap gap-1">
                    {job.required_skills.map((s) => <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>)}
                  </div>
                </div>
              )}

              {job.required_certifications.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--brand-text-muted)' }}>Required Certifications</p>
                  <div className="flex flex-wrap gap-1">
                    {job.required_certifications.map((c) => <Badge key={c} variant="outline" className="text-xs">{c}</Badge>)}
                  </div>
                </div>
              )}

              {job.required_languages.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--brand-text-muted)' }}>Languages</p>
                  <div className="flex flex-wrap gap-1">
                    {job.required_languages.map((l) => <Badge key={l} variant="outline" className="text-xs">{l}</Badge>)}
                  </div>
                </div>
              )}

              {job.documents_required.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--brand-text-muted)' }}>Documents Required</p>
                  <div className="flex flex-wrap gap-1">
                    {job.documents_required.map((d) => (
                      <Badge key={d} variant="outline" className="text-xs">{DOCUMENT_TYPE_LABELS[d] ?? d}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            {/* Nice to have */}
            {(job.nice_to_have || job.role_category) && (
              <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Additional Info</h3>
                <dl className="space-y-2 text-sm">
                  <DetailRow label="Category" value={job.role_category} />
                </dl>
                {job.nice_to_have && (
                  <div className="mt-3">
                    <p className="text-xs font-medium mb-1" style={{ color: 'var(--brand-text-muted)' }}>Nice to Have</p>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--brand-text-primary)' }}>{job.nice_to_have}</p>
                  </div>
                )}
              </Card>
            )}
          </div>

          {/* Full description */}
          {job.job_description_full && (
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Job Description</h3>
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--brand-text-primary)' }}>
                {job.job_description_full}
              </p>
            </Card>
          )}
        </TabsContent>

        {/* APPLICATIONS TAB */}
        <TabsContent value="applications" className="mt-5">
          {applications.length === 0 ? (
            <EmptyState icon={Users} message="No applications yet" sub="Use 'Find Matching Candidates' to surface candidates for this job." />
          ) : (
            <div className="space-y-3">
              {applications.map((app) => {
                const cand = app.candidate as { id: string; full_name: string; email: string | null; primary_role: string | null } | undefined
                return (
                  <Card key={app.id} className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link href={`/candidates/${app.candidate_id}`} className="group">
                          <p className="text-sm font-medium group-hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                            {cand?.full_name ?? 'Unknown Candidate'}
                          </p>
                        </Link>
                        {cand?.email && (
                          <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>{cand.email}</p>
                        )}
                        {cand?.primary_role && (
                          <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>{cand.primary_role}</p>
                        )}
                        <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
                          Added {formatRelative(app.created_at)}
                        </p>
                      </div>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0 ${APPLICATION_STATUS_COLORS[app.status]}`}>
                        {APPLICATION_STATUS_LABELS[app.status]}
                      </span>
                    </div>
                    {app.ai_match_explanation && (
                      <p className="text-xs mt-3 p-2 rounded-lg italic" style={{ backgroundColor: 'var(--brand-bg)', color: 'var(--brand-text-muted)' }}>
                        {app.ai_match_explanation}
                      </p>
                    )}
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* TIMELINE TAB */}
        <TabsContent value="timeline" className="mt-5">
          {timeline.length === 0 ? (
            <EmptyState icon={Clock} message="No activity yet" sub="Actions taken on this job will appear here." />
          ) : (
            <div className="space-y-1">
              {timeline.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 py-2.5 border-b last:border-0" style={{ borderColor: 'var(--brand-border)' }}>
                  <div
                    className="w-2 h-2 rounded-full mt-2 flex-shrink-0"
                    style={{ backgroundColor: entry.actor_type === 'ai' ? 'var(--brand-accent)' : 'var(--brand-info)' }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>
                      <span className="font-medium capitalize">{entry.actor_type}</span>
                      {' '}
                      <span style={{ color: 'var(--brand-text-muted)' }}>{entry.action.replace(/_/g, ' ')}</span>
                    </p>
                    {entry.details && Object.keys(entry.details as object).length > 0 && (
                      <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                        {JSON.stringify(entry.details)}
                      </p>
                    )}
                  </div>
                  <span className="text-xs flex-shrink-0" style={{ color: 'var(--brand-text-muted)' }}>
                    {formatRelative(entry.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Match Candidates Modal */}
      <Dialog open={matchOpen} onOpenChange={(o) => { if (!matchLoading) setMatchOpen(o) }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles size={16} style={{ color: 'var(--brand-accent)' }} />
              Candidate Match Analysis
              <span className="ai-badge ml-1"><Sparkles size={9} className="inline mr-0.5" />AI</span>
            </DialogTitle>
          </DialogHeader>

          {matchLoading ? (
            <div className="space-y-4 py-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2 p-4 rounded-lg border" style={{ borderColor: 'var(--brand-border)' }}>
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-16 w-full mt-2" />
                </div>
              ))}
              <p className="text-xs text-center" style={{ color: 'var(--brand-text-muted)' }}>Analysing active candidates…</p>
            </div>
          ) : matchResults && matchResults.length === 0 ? (
            <EmptyState icon={Users} message="No results" sub="No candidates could be analysed." />
          ) : (
            <div className="space-y-4 py-2">
              <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                AI factual comparison only — you decide who to apply.
              </p>
              {(matchResults ?? []).map((result) => (
                <div key={result.candidateId} className="rounded-lg border p-4 space-y-3" style={{ borderColor: 'var(--brand-border)' }}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link href={`/candidates/${result.candidateId}`} className="text-sm font-semibold hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                        {result.candidateName}
                      </Link>
                    </div>
                    {appliedIds.has(result.candidateId) ? (
                      <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-100 px-2 py-1 rounded-full flex-shrink-0">
                        <CheckCircle2 size={11} /> Applied
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        className="h-7 text-xs flex-shrink-0"
                        disabled={applyingId === result.candidateId}
                        onClick={() => handleApplyCandidate(result)}
                      >
                        {applyingId === result.candidateId && <Loader2 size={12} className="animate-spin mr-1" />}
                        Apply Candidate
                      </Button>
                    )}
                  </div>

                  {result.error ? (
                    <p className="text-xs flex items-center gap-1 text-red-600">
                      <AlertCircle size={11} /> {result.error}
                    </p>
                  ) : (
                    <>
                      {result.alignmentPoints.length > 0 && (
                        <div>
                          <p className="text-xs font-medium mb-1" style={{ color: 'var(--brand-success)' }}>Alignment</p>
                          <ul className="space-y-0.5">
                            {result.alignmentPoints.map((pt, i) => (
                              <li key={i} className="text-xs flex items-start gap-1.5">
                                <span className="text-green-500 flex-shrink-0">·</span>
                                <span style={{ color: 'var(--brand-text-primary)' }}>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {result.gaps.length > 0 && (
                        <div>
                          <p className="text-xs font-medium mb-1" style={{ color: 'var(--brand-warning)' }}>Gaps / Unknowns</p>
                          <ul className="space-y-0.5">
                            {result.gaps.map((g, i) => (
                              <li key={i} className="text-xs flex items-start gap-1.5">
                                <span className="text-amber-500 flex-shrink-0">·</span>
                                <span style={{ color: 'var(--brand-text-primary)' }}>{g}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {result.clarifyingQuestions.length > 0 && (
                        <div>
                          <p className="text-xs font-medium mb-1" style={{ color: 'var(--brand-info)' }}>Clarifying Questions</p>
                          <ul className="space-y-0.5">
                            {result.clarifyingQuestions.map((q, i) => (
                              <li key={i} className="text-xs flex items-start gap-1.5">
                                <span className="text-blue-500 flex-shrink-0">·</span>
                                <span style={{ color: 'var(--brand-text-primary)' }}>{q}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Metric({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={14} style={{ color: 'var(--brand-text-muted)' }} />
      <div>
        <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{label}</p>
        <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{value}</p>
      </div>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <div className="flex items-baseline gap-2">
      <dt className="w-32 flex-shrink-0 text-xs" style={{ color: 'var(--brand-text-muted)' }}>{label}</dt>
      <dd className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>{value}</dd>
    </div>
  )
}

function EmptyState({ icon: Icon, message, sub }: { icon: React.ElementType; message: string; sub: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Icon size={32} style={{ color: 'var(--brand-text-muted)' }} className="mb-3 opacity-40" />
      <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{message}</p>
      <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>{sub}</p>
    </div>
  )
}
