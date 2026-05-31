'use client'

import { useState, useEffect } from 'react'
import { Phone, Mail, Sparkles, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { MessageTemplate, FollowUpChannel } from '@/lib/types/database'

interface Props {
  open: boolean
  onClose: () => void
  candidateId: string
  applicationId?: string
  agencyId: string
  recruiterId: string
}

interface CandidateInfo {
  full_name: string
  first_name: string | null
  whatsapp_number: string | null
  email: string | null
}

function fillTemplate(body: string, vars: Record<string, string>): string {
  return body.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? `{{${key}}}`)
}

const MAX_CHARS: Record<FollowUpChannel, number> = {
  whatsapp: 500,
  email:    1500,
  sms:      160,
}

export function MessageComposer({ open, onClose, candidateId, applicationId, agencyId, recruiterId }: Props) {
  const [step, setStep] = useState<'channel' | 'compose'>('channel')
  const [channel, setChannel] = useState<FollowUpChannel | null>(null)
  const [candidate, setCandidate] = useState<CandidateInfo | null>(null)
  const [recruiterName, setRecruiterName] = useState('')
  const [templates, setTemplates] = useState<MessageTemplate[]>([])
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [messageBody, setMessageBody] = useState('')
  const [subject, setSubject] = useState('')
  const [aiDrafted, setAiDrafted] = useState(false)
  const [sending, setSending] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)

  // Fetch candidate + recruiter info when dialog opens
  useEffect(() => {
    if (!open || !candidateId) return
    const supabase = createClient()

    supabase.from('candidates')
      .select('full_name, first_name, whatsapp_number, email')
      .eq('id', candidateId)
      .single()
      .then(({ data }) => { if (data) setCandidate(data as CandidateInfo) })

    if (recruiterId) {
      supabase.from('recruiters')
        .select('full_name')
        .eq('id', recruiterId)
        .single()
        .then(({ data }) => {
          if (data) setRecruiterName((data as { full_name: string }).full_name)
        })
    }
  }, [open, candidateId, recruiterId])

  // Fetch templates when channel selected
  useEffect(() => {
    if (!channel || !agencyId) return
    const supabase = createClient()
    supabase.from('message_templates')
      .select('*')
      .eq('agency_id', agencyId)
      .eq('channel', channel)
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => setTemplates((data ?? []) as MessageTemplate[]))
  }, [channel, agencyId])

  function handleChannelSelect(ch: FollowUpChannel) {
    setChannel(ch)
    setStep('compose')
    setSelectedTemplateId('')
    setMessageBody('')
    setSubject('')
    setAiDrafted(false)
  }

  function handleTemplateSelect(templateId: string) {
    setSelectedTemplateId(templateId)
    if (!templateId) return

    const tmpl = templates.find((t) => t.id === templateId)
    if (!tmpl) return

    const vars: Record<string, string> = {
      candidate_name:       candidate?.full_name ?? '',
      candidate_first_name: candidate?.first_name ?? candidate?.full_name?.split(' ')[0] ?? '',
      recruiter_name:       recruiterName,
    }

    setMessageBody(fillTemplate(tmpl.body_template, vars))
    setSubject(tmpl.subject ? fillTemplate(tmpl.subject, vars) : '')
    setAiDrafted(false)
  }

  async function handleAiPersonalize() {
    if (!channel || !messageBody) return
    setAiLoading(true)
    const tmpl = templates.find((t) => t.id === selectedTemplateId)

    try {
      const res = await fetch('/api/ai/draft-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId,
          channel,
          purpose: tmpl?.purpose ?? 'follow_up_nudge',
          templateBody: messageBody,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed')
      setMessageBody(json.draftMessage)
      if (json.subject) setSubject(json.subject)
      setAiDrafted(true)
      toast.success('Message personalized with AI')
    } catch {
      toast.error('AI personalization failed. Please try again.')
    } finally {
      setAiLoading(false)
    }
  }

  async function handleSend() {
    if (!channel || !messageBody.trim()) {
      toast.error('Please write a message before sending.')
      return
    }
    setSending(true)

    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId,
          applicationId,
          channel,
          messageBody: messageBody.trim(),
          subject:     subject.trim() || undefined,
          templateId:  selectedTemplateId || undefined,
          aiDrafted,
          agencyId,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Failed')
      toast.success('Message queued for delivery')
      handleClose()
    } catch {
      toast.error('Failed to queue message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  function handleClose() {
    setStep('channel')
    setChannel(null)
    setSelectedTemplateId('')
    setMessageBody('')
    setSubject('')
    setAiDrafted(false)
    onClose()
  }

  const maxChars = channel ? MAX_CHARS[channel] : 500
  const overLimit = messageBody.length > maxChars

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle>
            {step === 'channel' ? 'Send Follow-up' :
              channel === 'whatsapp' ? 'WhatsApp Message' : 'Email Message'}
          </DialogTitle>
        </DialogHeader>

        {step === 'channel' ? (
          <div className="space-y-4 mt-2">
            {candidate && (
              <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                To:{' '}
                <span className="font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                  {candidate.full_name}
                </span>
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleChannelSelect('whatsapp')}
                disabled={!candidate?.whatsapp_number}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:border-teal-500 hover:bg-teal-50"
                style={{ borderColor: 'var(--brand-border)' }}
              >
                <Phone size={22} className="text-green-600" />
                <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                  WhatsApp
                </span>
                <span className="text-xs text-center leading-tight" style={{ color: 'var(--brand-text-muted)' }}>
                  {candidate?.whatsapp_number ?? 'No number on file'}
                </span>
              </button>

              <button
                onClick={() => handleChannelSelect('email')}
                disabled={!candidate?.email}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:border-teal-500 hover:bg-teal-50"
                style={{ borderColor: 'var(--brand-border)' }}
              >
                <Mail size={22} className="text-blue-600" />
                <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                  Email
                </span>
                <span className="text-xs text-center leading-tight truncate max-w-full" style={{ color: 'var(--brand-text-muted)' }}>
                  {candidate?.email ?? 'No email on file'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            {/* Template picker */}
            <div className="space-y-1">
              <Label>Template</Label>
              <Select
                value={selectedTemplateId}
                onValueChange={(v) => { if (v !== null) handleTemplateSelect(v) }}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Custom message (no template)">
                    {selectedTemplateId
                      ? (templates.find((t) => t.id === selectedTemplateId)?.name ?? 'Template')
                      : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Custom message</SelectItem>
                  {templates.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Subject — email only */}
            {channel === 'email' && (
              <div className="space-y-1">
                <Label htmlFor="msg-subject">Subject</Label>
                <Input
                  id="msg-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter subject line…"
                  className="h-9"
                />
              </div>
            )}

            {/* Message body */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="msg-body">Message</Label>
                {aiDrafted && (
                  <span className="ai-badge">
                    <Sparkles size={8} className="inline mr-0.5" />AI
                  </span>
                )}
              </div>
              <Textarea
                id="msg-body"
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder="Write your message…"
                rows={channel === 'whatsapp' ? 5 : 7}
                className="resize-none text-sm"
              />
              <p
                className="text-[10px]"
                style={{ color: overLimit ? 'var(--brand-danger)' : 'var(--brand-text-muted)' }}
              >
                {messageBody.length} / {maxChars} chars
                {overLimit && ' — too long'}
              </p>
            </div>

            {/* Available variables help text */}
            <p className="text-[10px] leading-relaxed" style={{ color: 'var(--brand-text-muted)' }}>
              Variables: {'{{candidate_name}} {{candidate_first_name}} {{job_title}} {{recruiter_name}} {{upload_link}} {{interview_date}}'}
            </p>

            {/* AI personalize */}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 h-8 text-xs"
              onClick={handleAiPersonalize}
              disabled={aiLoading || !messageBody.trim()}
            >
              {aiLoading
                ? <Loader2 size={12} className="animate-spin" />
                : <Sparkles size={12} style={{ color: 'var(--brand-accent)' }} />}
              Personalize with AI
            </Button>

            {/* Footer */}
            <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: 'var(--brand-border)' }}>
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => setStep('channel')}>
                ← Back
              </Button>
              <Button
                size="sm"
                onClick={handleSend}
                disabled={sending || !messageBody.trim() || overLimit}
                className="gap-1.5"
              >
                {sending && <Loader2 size={13} className="animate-spin" />}
                {sending ? 'Queuing…' : 'Queue for Sending'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
