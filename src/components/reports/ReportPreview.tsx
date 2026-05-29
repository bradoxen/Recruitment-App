'use client'

import { useState } from 'react'
import { ChevronUp, ChevronDown, RefreshCw, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

export interface CandidateProfile {
  candidateId: string
  candidateName: string
  profileSummary: string
  relevantQualifications: string[]
  languagesAndCerts: string
  availability: string
}

export interface ReportMeta {
  agencyName: string
  jobTitle: string
  clientName: string
  date: string
}

interface Props {
  profiles: CandidateProfile[]
  meta: ReportMeta
  onChange: (profiles: CandidateProfile[]) => void
  onRegenerate?: (candidateId: string) => Promise<void>
}

function EditableField({
  value,
  onChange,
  rows = 3,
}: {
  value: string
  onChange: (v: string) => void
  rows?: number
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  function commit() {
    onChange(draft.trim())
    setEditing(false)
  }

  if (editing) {
    return (
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setDraft(value)
            setEditing(false)
          }
        }}
        autoFocus
        rows={rows}
        className="text-sm resize-none w-full"
      />
    )
  }

  return (
    <p
      onClick={() => {
        setDraft(value)
        setEditing(true)
      }}
      className="text-sm cursor-text hover:bg-teal-50 rounded px-1 -mx-1 py-0.5 transition-colors min-h-[1.4rem]"
      style={{ color: 'var(--brand-text-primary)', lineHeight: '1.65' }}
      title="Click to edit"
    >
      {value || (
        <span className="italic" style={{ color: 'var(--brand-text-muted)' }}>
          Click to add…
        </span>
      )}
    </p>
  )
}

export function ReportPreview({ profiles, meta, onChange, onRegenerate }: Props) {
  const [regenerating, setRegenerating] = useState<string | null>(null)

  function move(idx: number, dir: -1 | 1) {
    const next = [...profiles]
    const target = idx + dir
    if (target < 0 || target >= next.length) return
    const temp = next[idx]
    next[idx] = next[target]
    next[target] = temp
    onChange(next)
  }

  function updateProfile(idx: number, patch: Partial<CandidateProfile>) {
    const next = [...profiles]
    next[idx] = { ...next[idx], ...patch }
    onChange(next)
  }

  function updateQual(profileIdx: number, qualIdx: number, value: string) {
    const next = [...profiles]
    const quals = [...next[profileIdx].relevantQualifications]
    quals[qualIdx] = value
    next[profileIdx] = { ...next[profileIdx], relevantQualifications: quals }
    onChange(next)
  }

  async function handleRegenerate(candidateId: string) {
    if (!onRegenerate) return
    setRegenerating(candidateId)
    try {
      await onRegenerate(candidateId)
    } finally {
      setRegenerating(null)
    }
  }

  const dateStr = new Date(meta.date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div
      id="report-preview"
      className="rounded-xl border bg-white"
      style={{ borderColor: 'var(--brand-border)' }}
    >
      {/* Report header */}
      <div className="p-6 border-b" style={{ borderColor: 'var(--brand-border)' }}>
        <p
          className="text-xs font-semibold uppercase tracking-wider mb-1"
          style={{ color: 'var(--brand-text-muted)' }}
        >
          {meta.agencyName}
        </p>
        <h2 className="text-xl font-bold mb-0.5" style={{ color: 'var(--brand-text-primary)' }}>
          Candidate Shortlist
        </h2>
        <p className="text-sm font-medium mb-2" style={{ color: 'var(--brand-text-primary)' }}>
          {meta.jobTitle}
        </p>
        <div className="flex flex-wrap gap-4 text-sm" style={{ color: 'var(--brand-text-muted)' }}>
          <span>
            Client:{' '}
            <strong style={{ color: 'var(--brand-text-primary)' }}>{meta.clientName}</strong>
          </span>
          <span>Date: {dateStr}</span>
        </div>
        <div className="flex items-center gap-1.5 mt-3">
          <span className="ai-badge">
            <Sparkles size={10} />
            AI
          </span>
          <span className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
            AI-generated — click any text section to edit before downloading
          </span>
        </div>
      </div>

      {/* Candidate sections */}
      <div className="divide-y" style={{ borderColor: 'var(--brand-border)' }}>
        {profiles.map((profile, idx) => (
          <div key={profile.candidateId} className="p-6">
            {/* Candidate header row */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100"
                  style={{ color: 'var(--brand-text-muted)' }}
                >
                  {idx + 1}
                </span>
                <h3 className="text-base font-semibold" style={{ color: 'var(--brand-text-primary)' }}>
                  {profile.candidateName}
                </h3>
                <span className="ai-badge">
                  <Sparkles size={10} />
                  AI
                </span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                {onRegenerate && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs gap-1"
                    disabled={!!regenerating}
                    onClick={() => handleRegenerate(profile.candidateId)}
                  >
                    <RefreshCw
                      size={11}
                      className={regenerating === profile.candidateId ? 'animate-spin' : ''}
                    />
                    {regenerating === profile.candidateId ? 'Regenerating…' : 'Regenerate'}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  title="Move up"
                >
                  <ChevronUp size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  disabled={idx === profiles.length - 1}
                  onClick={() => move(idx, 1)}
                  title="Move down"
                >
                  <ChevronDown size={14} />
                </Button>
              </div>
            </div>

            {/* Profile summary */}
            <div className="mb-4">
              <p
                className="text-xs font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--brand-text-muted)' }}
              >
                Profile
              </p>
              <EditableField
                value={profile.profileSummary}
                onChange={(v) => updateProfile(idx, { profileSummary: v })}
                rows={4}
              />
            </div>

            {/* Relevant qualifications */}
            <div className="mb-4">
              <p
                className="text-xs font-semibold uppercase tracking-wide mb-2"
                style={{ color: 'var(--brand-text-muted)' }}
              >
                Relevant Qualifications
              </p>
              <ul className="space-y-1.5">
                {profile.relevantQualifications.map((qual, qi) => (
                  <li key={qi} className="flex items-start gap-2">
                    <span className="mt-1 shrink-0 text-teal-500 font-bold text-sm">•</span>
                    <EditableField
                      value={qual}
                      onChange={(v) => updateQual(idx, qi, v)}
                      rows={2}
                    />
                  </li>
                ))}
              </ul>
            </div>

            {/* Languages & certs */}
            <div className="mb-4">
              <p
                className="text-xs font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--brand-text-muted)' }}
              >
                Languages & Certifications
              </p>
              <EditableField
                value={profile.languagesAndCerts}
                onChange={(v) => updateProfile(idx, { languagesAndCerts: v })}
                rows={2}
              />
            </div>

            {/* Availability */}
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--brand-text-muted)' }}
              >
                Availability & Salary
              </p>
              <EditableField
                value={profile.availability}
                onChange={(v) => updateProfile(idx, { availability: v })}
                rows={2}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Report footer */}
      <div
        className="px-6 py-3 border-t text-center text-xs"
        style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-text-muted)' }}
      >
        Prepared by {meta.agencyName} — Confidential
      </div>
    </div>
  )
}
