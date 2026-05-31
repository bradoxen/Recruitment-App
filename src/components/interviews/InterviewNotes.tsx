'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { updateInterviewNotes } from '@/hooks/use-interviews'
import type { Interview, InterviewOutcome } from '@/lib/types/database'

interface Props {
  interview: Interview
  agencyId: string
  recruiterId: string
  onSaved: () => void
}

const OUTCOME_OPTIONS: { value: InterviewOutcome; label: string; color: string }[] = [
  { value: 'advance',  label: 'Advance', color: 'bg-green-100 text-green-700 border-green-300' },
  { value: 'hold',     label: 'Hold',    color: 'bg-amber-100 text-amber-700 border-amber-300' },
  { value: 'decline',  label: 'Decline', color: 'bg-red-100 text-red-600 border-red-200' },
]

export function InterviewNotes({ interview, agencyId, recruiterId, onSaved }: Props) {
  const [recruiterNotes, setRecruiterNotes] = useState(interview.recruiter_notes ?? '')
  const [feedback, setFeedback] = useState(interview.interviewer_feedback ?? '')
  const [outcome, setOutcome] = useState<InterviewOutcome | null>(interview.outcome ?? null)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!outcome) { toast.error('Select an outcome before saving.'); return }
    setSaving(true)

    const { success, error } = await updateInterviewNotes({
      interviewId:         interview.id,
      agencyId,
      recruiterId,
      recruiterNotes,
      interviewerFeedback: feedback,
      outcome,
    })

    if (success) {
      toast.success('Interview notes saved')
      if (outcome === 'advance') {
        toast.info('Consider moving the candidate to "Interviewed" in the pipeline.', { duration: 5000 })
      } else if (outcome === 'decline') {
        toast.info('Consider updating the candidate status in the pipeline.', { duration: 5000 })
      }
      onSaved()
    } else {
      toast.error(error ?? 'Failed to save notes')
    }
    setSaving(false)
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="iv-recruiter-notes">Recruiter Notes</Label>
        <Textarea
          id="iv-recruiter-notes"
          value={recruiterNotes}
          onChange={(e) => setRecruiterNotes(e.target.value)}
          placeholder="Your observations, key points discussed…"
          rows={4}
          className="resize-none text-sm"
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="iv-feedback">Interviewer Feedback</Label>
        <Textarea
          id="iv-feedback"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Feedback from the interviewer(s)…"
          rows={4}
          className="resize-none text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label>Outcome <span className="text-red-500">*</span></Label>
        <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
          This is a recruiter decision — not set by AI.
        </p>
        <div className="flex gap-2">
          {OUTCOME_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setOutcome(opt.value)}
              className={`flex-1 py-2 px-3 rounded-lg border-2 text-sm font-medium transition-all ${
                outcome === opt.value
                  ? opt.color + ' border-current'
                  : 'border-transparent hover:border-slate-200'
              }`}
              style={outcome !== opt.value ? { borderColor: 'var(--brand-border)', color: 'var(--brand-text-muted)' } : {}}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <Button
        onClick={handleSave}
        disabled={saving || !outcome}
        size="sm"
        className="gap-1.5"
      >
        {saving && <Loader2 size={13} className="animate-spin" />}
        Save Notes
      </Button>
    </div>
  )
}
