'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, Sparkles, MapPin, Phone, Mail, MessageSquare,
  Briefcase, GraduationCap, Globe, FileText, Clock, ExternalLink,
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { StatusBadge } from './StatusBadge'
import { ParseStatusBadge } from './ParseStatusBadge'
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_COLORS, DOC_VERIFICATION_COLORS, DOC_VERIFICATION_LABELS, DOCUMENT_TYPE_LABELS } from '@/lib/utils/constants'
import { formatDate, formatRelative, formatExperience, formatFileSize } from '@/lib/utils/formatters'
import type { Candidate, Application, Document, FollowUp, AuditLog } from '@/lib/types/database'

interface Props {
  candidate: Candidate
  applications: Application[]
  documents: Document[]
  messages: FollowUp[]
  timeline: AuditLog[]
  recruiterId: string
  agencyId: string
  initialTab: string
}

const SOURCE_LABELS: Record<string, string> = {
  whatsapp:      'WhatsApp',
  email:         'Email',
  job_board:     'Job Board',
  referral:      'Referral',
  walk_in:       'Walk-in',
  manual_upload: 'Manual Upload',
  website_form:  'Website Form',
}

export function CandidateDetailClient({
  candidate,
  applications,
  documents,
  messages,
  timeline,
  initialTab,
}: Props) {
  const [activeTab, setActiveTab] = useState(initialTab)

  const initials = candidate.full_name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Back + breadcrumb */}
      <div className="flex items-center gap-2">
        <Link href="/candidates" className="flex items-center gap-1.5 text-sm hover:underline" style={{ color: 'var(--brand-text-muted)' }}>
          <ArrowLeft size={14} />
          Candidates
        </Link>
        <span style={{ color: 'var(--brand-text-muted)' }}>/</span>
        <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
          {candidate.full_name}
        </span>
      </div>

      {/* Profile header card */}
      <Card className="p-5 border" style={{ borderColor: 'var(--brand-border)' }}>
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            {initials}
          </div>

          {/* Name + meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>
                  {candidate.full_name}
                </h1>
                <div className="flex items-center flex-wrap gap-3 mt-1">
                  {candidate.primary_role && (
                    <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                      <Briefcase size={13} />
                      {candidate.primary_role}
                    </span>
                  )}
                  {(candidate.current_city || candidate.current_country) && (
                    <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                      <MapPin size={13} />
                      {[candidate.current_city, candidate.current_country].filter(Boolean).join(', ')}
                    </span>
                  )}
                  {candidate.years_experience != null && (
                    <span className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                      {formatExperience(candidate.years_experience)}
                    </span>
                  )}
                </div>
              </div>

              {/* Badges + actions */}
              <div className="flex items-center gap-2 flex-wrap">
                <StatusBadge status={candidate.current_status} />
                <ParseStatusBadge status={candidate.parse_status} />
                {candidate.cv_file_url && (
                  <a href={candidate.cv_file_url} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="gap-1.5 h-7 text-xs">
                      <FileText size={12} />
                      View CV
                      <ExternalLink size={10} />
                    </Button>
                  </a>
                )}
              </div>
            </div>

            {/* Contact info */}
            <div className="flex items-center flex-wrap gap-4 mt-3">
              {candidate.email && (
                <a href={`mailto:${candidate.email}`} className="flex items-center gap-1.5 text-xs hover:underline" style={{ color: 'var(--brand-info)' }}>
                  <Mail size={12} />
                  {candidate.email}
                </a>
              )}
              {candidate.phone && (
                <a href={`tel:${candidate.phone}`} className="flex items-center gap-1.5 text-xs hover:underline" style={{ color: 'var(--brand-info)' }}>
                  <Phone size={12} />
                  {candidate.phone}
                </a>
              )}
              {candidate.whatsapp_number && (
                <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                  <MessageSquare size={12} />
                  {candidate.whatsapp_number}
                </span>
              )}
              {candidate.source && (
                <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                  Source: {SOURCE_LABELS[candidate.source] ?? candidate.source}
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList variant="line" className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-0 pb-0">
          {[
            { value: 'profile',      label: 'Profile' },
            { value: 'applications', label: `Applications (${applications.length})` },
            { value: 'documents',    label: `Documents (${documents.length})` },
            { value: 'messages',     label: `Messages (${messages.length})` },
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

        {/* PROFILE TAB */}
        <TabsContent value="profile" className="mt-5 space-y-5">
          {/* AI Summary */}
          {candidate.ai_summary && (
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={14} style={{ color: 'var(--brand-accent)' }} />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--brand-text-primary)' }}>AI Summary</h3>
                <span className="ai-badge ml-1">
                  <Sparkles size={9} className="inline mr-0.5" />AI
                </span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--brand-text-muted)' }}>
                {candidate.ai_summary}
              </p>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Personal details */}
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Personal Details</h3>
              <dl className="space-y-2 text-sm">
                <DetailRow label="Nationality" value={candidate.nationality} />
                <DetailRow label="Date of Birth" value={formatDate(candidate.date_of_birth)} />
                <DetailRow label="Gender" value={candidate.gender} />
                <DetailRow label="Willing to Relocate" value={candidate.willing_to_relocate == null ? null : candidate.willing_to_relocate ? 'Yes' : 'No'} />
                <DetailRow label="Notice Period" value={candidate.notice_period} />
                <DetailRow label="Availability" value={formatDate(candidate.availability_date)} />
                <DetailRow label="Work Auth" value={candidate.work_authorization} />
                <DetailRow
                  label="Expected Salary"
                  value={candidate.expected_salary != null
                    ? `${candidate.salary_currency ?? 'USD'} ${candidate.expected_salary.toLocaleString()}`
                    : null}
                />
              </dl>
            </Card>

            {/* Skills */}
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Skills</h3>
              {candidate.skills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {candidate.skills.map((skill) => (
                    <Badge key={skill} variant="secondary" className="text-xs">{skill}</Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>No skills recorded</p>
              )}

              {candidate.languages.length > 0 && (
                <>
                  <h3 className="text-sm font-semibold mt-4 mb-2 flex items-center gap-1.5" style={{ color: 'var(--brand-text-primary)' }}>
                    <Globe size={13} />
                    Languages
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.languages.map((l) => (
                      <Badge key={l.language} variant="outline" className="text-xs">
                        {l.language} · {l.proficiency}
                      </Badge>
                    ))}
                  </div>
                </>
              )}

              {candidate.tags.length > 0 && (
                <>
                  <h3 className="text-sm font-semibold mt-4 mb-2" style={{ color: 'var(--brand-text-primary)' }}>Tags</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                </>
              )}
            </Card>
          </div>

          {/* Work History */}
          {candidate.work_history.length > 0 && (
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--brand-text-primary)' }}>
                <Briefcase size={13} />
                Work History
              </h3>
              <div className="space-y-3">
                {candidate.work_history.map((w, i) => (
                  <div key={i} className="border-l-2 pl-3" style={{ borderColor: 'var(--brand-border)' }}>
                    <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{w.title}</p>
                    <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{w.company}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>{w.start} – {w.end}</p>
                    {w.summary && <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--brand-text-muted)' }}>{w.summary}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Education */}
          {candidate.education.length > 0 && (
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--brand-text-primary)' }}>
                <GraduationCap size={13} />
                Education
              </h3>
              <div className="space-y-2">
                {candidate.education.map((e, i) => (
                  <div key={i}>
                    <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{e.degree}</p>
                    <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                      {e.institution}{e.year ? ` · ${e.year}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Certifications */}
          {candidate.certifications.length > 0 && (
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Certifications</h3>
              <div className="space-y-2">
                {candidate.certifications.map((cert, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{cert.name}</p>
                      <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                        {cert.issuer}{cert.year ? ` · ${cert.year}` : ''}
                      </p>
                    </div>
                    {cert.expiry && (
                      <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                        Expires {formatDate(cert.expiry)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </TabsContent>

        {/* APPLICATIONS TAB */}
        <TabsContent value="applications" className="mt-5">
          {applications.length === 0 ? (
            <EmptyState icon={Briefcase} message="No applications yet" sub="This candidate hasn't been matched to any jobs." />
          ) : (
            <div className="space-y-3">
              {applications.map((app) => {
                const job = app.job as { id: string; title: string; client?: { company_name: string } } | undefined
                return (
                  <Card key={app.id} className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                          {job?.title ?? 'Unknown Job'}
                        </p>
                        {job?.client?.company_name && (
                          <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                            {job.client.company_name}
                          </p>
                        )}
                        <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
                          Added {formatRelative(app.created_at)}
                        </p>
                      </div>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${APPLICATION_STATUS_COLORS[app.status]}`}>
                        {APPLICATION_STATUS_LABELS[app.status]}
                      </span>
                    </div>
                    {app.recruiter_notes && (
                      <p className="text-xs mt-3 p-2 rounded-lg" style={{ backgroundColor: 'var(--brand-bg)', color: 'var(--brand-text-muted)' }}>
                        {app.recruiter_notes}
                      </p>
                    )}
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* DOCUMENTS TAB */}
        <TabsContent value="documents" className="mt-5">
          {documents.length === 0 ? (
            <EmptyState icon={FileText} message="No documents" sub="Upload passport, visa, certifications, and other documents." />
          ) : (
            <div className="space-y-2">
              {documents.map((doc) => (
                <Card key={doc.id} className="p-4 border flex items-center gap-4" style={{ borderColor: 'var(--brand-border)' }}>
                  <FileText size={20} style={{ color: 'var(--brand-text-muted)' }} className="flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--brand-text-primary)' }}>
                      {doc.file_name ?? DOCUMENT_TYPE_LABELS[doc.document_type] ?? doc.document_type}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                      {DOCUMENT_TYPE_LABELS[doc.document_type]} · {formatFileSize(doc.file_size)} · Uploaded {formatDate(doc.uploaded_at)}
                      {doc.expiry_date && ` · Expires ${formatDate(doc.expiry_date)}`}
                    </p>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0 ${DOC_VERIFICATION_COLORS[doc.verification_status]}`}>
                    {DOC_VERIFICATION_LABELS[doc.verification_status]}
                  </span>
                  <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="sm" className="h-7 px-2">
                      <ExternalLink size={13} />
                    </Button>
                  </a>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* MESSAGES TAB */}
        <TabsContent value="messages" className="mt-5">
          {messages.length === 0 ? (
            <EmptyState icon={MessageSquare} message="No messages" sub="Follow-up messages sent to this candidate will appear here." />
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => (
                <Card key={msg.id} className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${msg.direction === 'outbound' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                      {msg.direction === 'outbound' ? 'Sent' : 'Received'}
                    </span>
                    <span className="text-xs capitalize px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {msg.channel}
                    </span>
                    {msg.ai_drafted && (
                      <span className="ai-badge">
                        <Sparkles size={9} className="inline mr-0.5" />AI
                      </span>
                    )}
                    <span className="text-xs ml-auto" style={{ color: 'var(--brand-text-muted)' }}>
                      {formatRelative(msg.sent_at ?? msg.created_at)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--brand-text-primary)' }}>
                    {msg.message_body}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TIMELINE TAB */}
        <TabsContent value="timeline" className="mt-5">
          {timeline.length === 0 ? (
            <EmptyState icon={Clock} message="No activity yet" sub="All actions on this candidate will be logged here." />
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
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <div className="flex items-baseline gap-2">
      <dt className="w-36 flex-shrink-0 text-xs" style={{ color: 'var(--brand-text-muted)' }}>{label}</dt>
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
