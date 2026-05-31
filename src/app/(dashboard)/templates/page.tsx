'use client'

import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Loader2, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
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
import { useCurrentRecruiter } from '@/hooks/use-current-recruiter'
import { createClient, createDynamicClient } from '@/lib/supabase/client'
import type { MessageTemplate } from '@/lib/types/database'

const PURPOSES = [
  { value: 'application_received', label: 'Application Received' },
  { value: 'document_request',     label: 'Document Request' },
  { value: 'interview_invite',     label: 'Interview Invite' },
  { value: 'follow_up_nudge',      label: 'Follow-up Nudge' },
  { value: 'status_update',        label: 'Status Update' },
  { value: 'general',              label: 'General' },
]

const WHATSAPP_STATUS_COLORS: Record<string, string> = {
  approved: 'bg-green-100 text-green-700',
  pending:  'bg-amber-100 text-amber-700',
  rejected: 'bg-red-100 text-red-600',
}

const schema = z.object({
  name:                   z.string().min(1, 'Name is required'),
  channel:                z.enum(['whatsapp', 'email', 'sms']),
  purpose:                z.string().optional(),
  subject:                z.string().optional(),
  body_template:          z.string().min(1, 'Message body is required'),
  whatsapp_template_name: z.string().optional(),
  is_active:              z.boolean().default(true),
})

type FormData = z.infer<typeof schema>

const DEFAULT_TEMPLATES: Omit<MessageTemplate, 'id' | 'agency_id' | 'created_by' | 'created_at' | 'updated_at' | 'whatsapp_template_status' | 'portal_login_email'>[] = [
  {
    name:                   'Application Received (WhatsApp)',
    channel:                'whatsapp',
    purpose:                'application_received',
    subject:                null,
    body_template:          'Hi {{candidate_first_name}}, this is {{recruiter_name}} from our team. We\'ve received your application and are reviewing your profile. We\'ll be in touch soon! 🙏',
    whatsapp_template_name: null,
    is_active:              true,
  },
  {
    name:                   'Application Received (Email)',
    channel:                'email',
    purpose:                'application_received',
    subject:                'Application Received — {{job_title}}',
    body_template:          'Hi {{candidate_first_name}},\n\nThank you for applying. We\'ve received your application and our team is currently reviewing your profile.\n\nWe\'ll reach out within the next few business days with an update.\n\nBest regards,\n{{recruiter_name}}',
    whatsapp_template_name: null,
    is_active:              true,
  },
  {
    name:                   'Document Request (WhatsApp)',
    channel:                'whatsapp',
    purpose:                'document_request',
    subject:                null,
    body_template:          'Hi {{candidate_first_name}}, to proceed with your application we need a few documents. Please upload them securely here: {{upload_link}}\n\nLet me know if you have any questions!',
    whatsapp_template_name: null,
    is_active:              true,
  },
  {
    name:                   'Interview Invitation (Email)',
    channel:                'email',
    purpose:                'interview_invite',
    subject:                'Interview Invitation — {{job_title}}',
    body_template:          'Hi {{candidate_first_name}},\n\nWe\'d like to invite you for an interview for the {{job_title}} position.\n\nDate: {{interview_date}}\nTime: {{interview_time}}\nLink: {{interview_link}}\n\nPlease confirm your availability by replying to this email.\n\nBest regards,\n{{recruiter_name}}',
    whatsapp_template_name: null,
    is_active:              true,
  },
  {
    name:                   'Follow-up Nudge (WhatsApp)',
    channel:                'whatsapp',
    purpose:                'follow_up_nudge',
    subject:                null,
    body_template:          'Hi {{candidate_first_name}}, just following up on our conversation about the {{job_title}} position. Are you still interested? Let me know if you have any questions 😊',
    whatsapp_template_name: null,
    is_active:              true,
  },
]

export default function TemplatesPage() {
  const { recruiter, loading: recruiterLoading } = useCurrentRecruiter()
  const [templates, setTemplates] = useState<MessageTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<MessageTemplate | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MessageTemplate | null>(null)
  const [seeding, setSeeding] = useState(false)

  const agencyId = recruiter?.agency_id ?? ''

  const fetchTemplates = useCallback(async () => {
    if (!agencyId) return
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('message_templates')
      .select('*')
      .eq('agency_id', agencyId)
      .order('channel')
      .order('name')
    setTemplates((data ?? []) as MessageTemplate[])
    setLoading(false)
  }, [agencyId])

  useEffect(() => { fetchTemplates() }, [fetchTemplates])

  async function handleToggleActive(tmpl: MessageTemplate) {
    const supabase = createDynamicClient()
    const { error } = await supabase
      .from('message_templates')
      .update({ is_active: !tmpl.is_active })
      .eq('id', tmpl.id)
    if (error) { toast.error('Update failed'); return }
    setTemplates((prev) => prev.map((t) => t.id === tmpl.id ? { ...t, is_active: !t.is_active } : t))
  }

  async function handleDelete() {
    if (!deleteTarget) return
    const supabase = createDynamicClient()
    const { error } = await supabase.from('message_templates').delete().eq('id', deleteTarget.id)
    if (error) { toast.error('Delete failed'); return }
    setTemplates((prev) => prev.filter((t) => t.id !== deleteTarget.id))
    toast.success('Template deleted')
    setDeleteTarget(null)
  }

  async function handleLoadDefaults() {
    if (!agencyId || !recruiter) return
    setSeeding(true)
    const supabase = createDynamicClient()
    const rows = DEFAULT_TEMPLATES.map((t) => ({
      ...t,
      agency_id:  agencyId,
      created_by: recruiter.id,
    }))
    const { error } = await supabase.from('message_templates').insert(rows)
    if (error) {
      toast.error('Failed to load defaults')
    } else {
      toast.success('5 default templates loaded')
      fetchTemplates()
    }
    setSeeding(false)
  }

  if (recruiterLoading) return <PageSkeleton />

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Message Templates</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
            {templates.length > 0
              ? `${templates.length} template${templates.length !== 1 ? 's' : ''}`
              : 'No templates yet'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {templates.length === 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 h-8 text-xs"
              onClick={handleLoadDefaults}
              disabled={seeding}
            >
              {seeding ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
              Load Defaults
            </Button>
          )}
          <Button
            size="sm"
            className="gap-1.5 h-8 text-xs"
            onClick={() => { setEditing(null); setModalOpen(true) }}
          >
            <Plus size={13} />
            Create Template
          </Button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton />
      ) : templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>No templates yet</p>
          <p className="text-xs mt-1" style={{ color: 'var(--brand-text-muted)' }}>
            Create templates to speed up follow-up messages, or load the 5 built-in defaults.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 mt-4 h-8 text-xs"
            onClick={handleLoadDefaults}
            disabled={seeding}
          >
            {seeding ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            Load Defaults
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left" style={{ borderColor: 'var(--brand-border)', backgroundColor: 'var(--brand-bg)' }}>
                <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Name</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Channel</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Purpose</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>WA Status</th>
                <th className="px-4 py-3 font-medium text-center" style={{ color: 'var(--brand-text-muted)' }}>Active</th>
                <th className="px-4 py-3 w-20" />
              </tr>
            </thead>
            <tbody>
              {templates.map((tmpl) => (
                <tr
                  key={tmpl.id}
                  className="border-b last:border-0 hover:bg-slate-50 transition-colors"
                  style={{ borderColor: 'var(--brand-border)' }}
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-sm" style={{ color: 'var(--brand-text-primary)' }}>{tmpl.name}</p>
                    {tmpl.subject && (
                      <p className="text-xs mt-0.5 truncate max-w-xs" style={{ color: 'var(--brand-text-muted)' }}>
                        Subj: {tmpl.subject}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                      tmpl.channel === 'whatsapp' ? 'bg-green-100 text-green-700' :
                      tmpl.channel === 'email' ? 'bg-blue-100 text-blue-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {tmpl.channel}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="text-sm capitalize" style={{ color: 'var(--brand-text-muted)' }}>
                      {PURPOSES.find((p) => p.value === tmpl.purpose)?.label ?? tmpl.purpose ?? '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    {tmpl.whatsapp_template_status ? (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${WHATSAPP_STATUS_COLORS[tmpl.whatsapp_template_status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {tmpl.whatsapp_template_status}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--brand-text-muted)' }}>—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggleActive(tmpl)}
                      className={`w-8 h-4 rounded-full transition-colors relative ${tmpl.is_active ? 'bg-teal-500' : 'bg-slate-200'}`}
                      title={tmpl.is_active ? 'Active — click to disable' : 'Inactive — click to enable'}
                    >
                      <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${tmpl.is_active ? 'right-0.5' : 'left-0.5'}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        onClick={() => { setEditing(tmpl); setModalOpen(true) }}
                      >
                        <Pencil size={13} style={{ color: 'var(--brand-text-muted)' }} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        onClick={() => setDeleteTarget(tmpl)}
                      >
                        <Trash2 size={13} className="text-red-400" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit modal */}
      <TemplateModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null) }}
        onSaved={() => { setModalOpen(false); setEditing(null); fetchTemplates() }}
        initialData={editing}
        agencyId={agencyId}
        recruiterId={recruiter?.id ?? ''}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null) }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete template?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget?.name}&rdquo; will be permanently deleted and removed from all future messages.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white" onClick={handleDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ─── Create / Edit Modal ────────────────────────────────────────────────────

interface ModalProps {
  open: boolean
  onClose: () => void
  onSaved: () => void
  initialData: MessageTemplate | null
  agencyId: string
  recruiterId: string
}

function TemplateModal({ open, onClose, onSaved, initialData, agencyId, recruiterId }: ModalProps) {
  const [submitting, setSubmitting] = useState(false)

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as unknown as Resolver<FormData>,
    defaultValues: {
      channel:   'whatsapp',
      is_active: true,
    },
  })

  const channel = watch('channel')

  useEffect(() => {
    if (open) {
      if (initialData) {
        reset({
          name:                   initialData.name,
          channel:                initialData.channel,
          purpose:                initialData.purpose ?? undefined,
          subject:                initialData.subject ?? undefined,
          body_template:          initialData.body_template,
          whatsapp_template_name: initialData.whatsapp_template_name ?? undefined,
          is_active:              initialData.is_active,
        })
      } else {
        reset({ channel: 'whatsapp', is_active: true })
      }
    }
  }, [open, initialData, reset])

  async function onSubmit(data: FormData) {
    setSubmitting(true)
    const supabase = createDynamicClient()

    const payload = {
      agency_id:              agencyId,
      name:                   data.name,
      channel:                data.channel,
      purpose:                data.purpose || null,
      subject:                data.subject || null,
      body_template:          data.body_template,
      whatsapp_template_name: data.whatsapp_template_name || null,
      is_active:              data.is_active,
      created_by:             initialData ? undefined : recruiterId,
    }

    const { error } = initialData
      ? await supabase.from('message_templates').update(payload).eq('id', initialData.id)
      : await supabase.from('message_templates').insert(payload)

    if (error) {
      toast.error(error.message)
    } else {
      toast.success(initialData ? 'Template updated' : 'Template created')
      onSaved()
    }
    setSubmitting(false)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto" showCloseButton>
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Template' : 'Create Template'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label htmlFor="tmpl-name">Name <span className="text-red-500">*</span></Label>
            <Input id="tmpl-name" {...register('name')} placeholder="Application Received (WhatsApp)" />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Channel</Label>
              <Select value={channel} onValueChange={(v) => { if (v !== null) setValue('channel', v as FormData['channel']) }}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Purpose</Label>
              <Select
                value={watch('purpose') ?? ''}
                onValueChange={(v) => { if (v !== null) setValue('purpose', v || undefined) }}
              >
                <SelectTrigger className="h-9"><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  {PURPOSES.map((p) => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {channel === 'email' && (
            <div className="space-y-1">
              <Label htmlFor="tmpl-subject">Subject line</Label>
              <Input id="tmpl-subject" {...register('subject')} placeholder="Application Received — {{job_title}}" />
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="tmpl-body">Message body <span className="text-red-500">*</span></Label>
            <Textarea
              id="tmpl-body"
              {...register('body_template')}
              placeholder="Hi {{candidate_first_name}}, …"
              rows={6}
              className="resize-none text-sm font-mono"
            />
            {errors.body_template && <p className="text-xs text-red-500">{errors.body_template.message}</p>}
            <p className="text-[10px]" style={{ color: 'var(--brand-text-muted)' }}>
              Variables: {'{{candidate_name}} {{candidate_first_name}} {{job_title}} {{recruiter_name}} {{agency_name}} {{upload_link}} {{interview_date}} {{interview_time}} {{interview_link}} {{status}}'}
            </p>
          </div>

          {channel === 'whatsapp' && (
            <div className="space-y-1">
              <Label htmlFor="tmpl-wa-name">WhatsApp template name (Meta approval tracking)</Label>
              <Input id="tmpl-wa-name" {...register('whatsapp_template_name')} placeholder="application_received_v1" />
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="tmpl-active"
              {...register('is_active')}
              className="rounded border"
              style={{ accentColor: 'var(--brand-accent)' }}
            />
            <Label htmlFor="tmpl-active" className="cursor-pointer">Active</Label>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto gap-1.5">
              {submitting && <Loader2 size={13} className="animate-spin" />}
              {initialData ? 'Save Changes' : 'Create Template'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between">
        <div className="space-y-2"><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-24" /></div>
        <Skeleton className="h-8 w-36" />
      </div>
      <TableSkeleton />
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b last:border-0 flex items-center gap-4" style={{ borderColor: 'var(--brand-border)' }}>
          <div className="flex-1 space-y-1.5"><Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-32" /></div>
          <Skeleton className="h-5 w-16 rounded-full hidden sm:block" />
          <Skeleton className="h-5 w-20 hidden md:block" />
          <Skeleton className="h-4 w-8" />
          <Skeleton className="h-6 w-14" />
        </div>
      ))}
    </div>
  )
}
