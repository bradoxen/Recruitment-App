'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, Building2, Mail, Phone, Globe, Briefcase,
  DollarSign, Clock, Users,
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { JobStatusBadge, JobPriorityBadge } from '@/components/jobs/JobBadges'
import { CreateJobModal } from '@/components/jobs/CreateJobModal'
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_COLORS } from '@/lib/utils/constants'
import { formatDate, formatRelative, formatSalary } from '@/lib/utils/formatters'
import type { Client, Job, Application, AuditLog } from '@/lib/types/database'

interface Props {
  client: Client
  jobs: Job[]
  placements: Application[]
  timeline: AuditLog[]
  recruiterId: string
  agencyId: string
  initialTab: string
}

export function ClientDetailClient({
  client,
  jobs,
  placements,
  timeline,
  recruiterId,
  agencyId,
  initialTab,
}: Props) {
  const [activeTab, setActiveTab] = useState(initialTab)

  const FEE_LABELS: Record<string, string> = {
    percentage:       'Percentage of salary',
    flat_fee:         'Flat fee',
    monthly_retainer: 'Monthly retainer',
  }

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Link href="/clients" className="flex items-center gap-1.5 text-sm hover:underline" style={{ color: 'var(--brand-text-muted)' }}>
          <ArrowLeft size={14} /> Clients
        </Link>
        <span style={{ color: 'var(--brand-text-muted)' }}>/</span>
        <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{client.company_name}</span>
      </div>

      {/* Header card */}
      <Card className="p-5 border" style={{ borderColor: 'var(--brand-border)' }}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'var(--brand-bg)', border: '1px solid var(--brand-border)' }}
            >
              <Building2 size={22} style={{ color: 'var(--brand-accent)' }} />
            </div>
            <div>
              <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>{client.company_name}</h1>
              <div className="flex items-center flex-wrap gap-3 mt-1">
                {client.industry && (
                  <span className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>{client.industry}</span>
                )}
                {(client.city || client.country) && (
                  <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                    {[client.city, client.country].filter(Boolean).join(', ')}
                  </span>
                )}
                {client.website && (
                  <a href={client.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs hover:underline" style={{ color: 'var(--brand-accent)' }}>
                    <Globe size={11} /> Website
                  </a>
                )}
              </div>
            </div>
          </div>

          <CreateJobModal
            agencyId={agencyId}
            recruiterId={recruiterId}
            initialClientId={client.id}
            onCreated={() => window.location.reload()}
          >
            <Button className="gap-2">
              <Briefcase size={15} />
              Create Job for Client
            </Button>
          </CreateJobModal>
        </div>

        {/* Contact row */}
        {(client.primary_contact_name || client.primary_contact_email || client.primary_contact_phone) && (
          <div className="flex items-center flex-wrap gap-4 mt-4 pt-4 border-t" style={{ borderColor: 'var(--brand-border)' }}>
            {client.primary_contact_name && (
              <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                {client.primary_contact_name}
              </span>
            )}
            {client.primary_contact_email && (
              <a href={`mailto:${client.primary_contact_email}`} className="flex items-center gap-1.5 text-xs hover:underline" style={{ color: 'var(--brand-info)' }}>
                <Mail size={12} /> {client.primary_contact_email}
              </a>
            )}
            {client.primary_contact_phone && (
              <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                <Phone size={12} /> {client.primary_contact_phone}
              </span>
            )}
          </div>
        )}
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList variant="line" className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-0">
          {[
            { value: 'overview',    label: 'Overview' },
            { value: 'jobs',        label: `Jobs (${jobs.length})` },
            { value: 'placements',  label: `Placements (${placements.length})` },
            { value: 'timeline',    label: 'Timeline' },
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

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="mt-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Contract terms */}
            <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--brand-text-primary)' }}>
                <DollarSign size={14} />
                Fee Structure
              </h3>
              <dl className="space-y-2 text-sm">
                <DetailRow label="Fee Type" value={FEE_LABELS[client.placement_fee_type] ?? client.placement_fee_type} />
                <DetailRow
                  label="Fee Value"
                  value={client.placement_fee_value != null
                    ? (client.placement_fee_type === 'percentage'
                        ? `${client.placement_fee_value}%`
                        : `${formatSalary(client.placement_fee_value)}`)
                    : null}
                />
                <DetailRow label="Payment Terms" value={`${client.payment_terms_days} days`} />
              </dl>
            </Card>

            {/* Notes */}
            {client.notes && (
              <Card className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Notes</h3>
                <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--brand-text-muted)' }}>
                  {client.notes}
                </p>
              </Card>
            )}

            {/* Secondary contacts */}
            {client.secondary_contacts.length > 0 && (
              <Card className="p-4 border lg:col-span-2" style={{ borderColor: 'var(--brand-border)' }}>
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--brand-text-primary)' }}>Additional Contacts</h3>
                <div className="space-y-3">
                  {client.secondary_contacts.map((contact, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <div>
                        <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>{contact.name}</p>
                        {contact.role && <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{contact.role}</p>}
                      </div>
                      {contact.email && (
                        <a href={`mailto:${contact.email}`} className="text-xs hover:underline" style={{ color: 'var(--brand-info)' }}>
                          {contact.email}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* JOBS TAB */}
        <TabsContent value="jobs" className="mt-5">
          {jobs.length === 0 ? (
            <EmptyState icon={Briefcase} message="No jobs yet" sub="Create the first job for this client." />
          ) : (
            <div className="space-y-3">
              {jobs.map((job) => (
                <Card key={job.id} className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link href={`/jobs/${job.id}`} className="group">
                        <p className="text-sm font-medium group-hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                          {job.title}
                        </p>
                      </Link>
                      <div className="flex items-center gap-3 mt-1">
                        {(job.location_city || job.location_country) && (
                          <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                            {[job.location_city, job.location_country].filter(Boolean).join(', ')}
                          </span>
                        )}
                        <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                          {job.vacancies} vacancy{job.vacancies !== 1 ? 'ies' : ''}
                        </span>
                        {job.deadline_date && (
                          <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                            Due {formatDate(job.deadline_date)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <JobPriorityBadge priority={job.priority} />
                      <JobStatusBadge status={job.status} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* PLACEMENTS TAB */}
        <TabsContent value="placements" className="mt-5">
          {placements.length === 0 ? (
            <EmptyState icon={Users} message="No placements yet" sub="Successful placements for this client will appear here." />
          ) : (
            <div className="space-y-3">
              {placements.map((app) => {
                const cand = app.candidate as { id: string; full_name: string; primary_role: string | null } | undefined
                const job = app.job as { id: string; title: string } | undefined
                return (
                  <Card key={app.id} className="p-4 border" style={{ borderColor: 'var(--brand-border)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link href={`/candidates/${app.candidate_id}`} className="group">
                          <p className="text-sm font-medium group-hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                            {cand?.full_name ?? 'Unknown'}
                          </p>
                        </Link>
                        {cand?.primary_role && (
                          <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>{cand.primary_role}</p>
                        )}
                        {job && (
                          <Link href={`/jobs/${job.id}`} className="text-xs mt-1 hover:underline block" style={{ color: 'var(--brand-accent)' }}>
                            {job.title}
                          </Link>
                        )}
                        <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
                          {formatRelative(app.status_changed_at)}
                        </p>
                      </div>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0 ${APPLICATION_STATUS_COLORS[app.status]}`}>
                        {APPLICATION_STATUS_LABELS[app.status]}
                      </span>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* TIMELINE TAB */}
        <TabsContent value="timeline" className="mt-5">
          {timeline.length === 0 ? (
            <EmptyState icon={Clock} message="No activity yet" sub="Actions on this client will appear here." />
          ) : (
            <div className="space-y-1">
              {timeline.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 py-2.5 border-b last:border-0" style={{ borderColor: 'var(--brand-border)' }}>
                  <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ backgroundColor: 'var(--brand-info)' }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>
                      <span className="font-medium capitalize">{entry.actor_type}</span>
                      {' '}
                      <span style={{ color: 'var(--brand-text-muted)' }}>{entry.action.replace(/_/g, ' ')}</span>
                    </p>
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
