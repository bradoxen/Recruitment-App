'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X, Plus, Briefcase } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { createDynamicClient } from '@/lib/supabase/client'
import { DOCUMENT_TYPE_LABELS } from '@/lib/utils/constants'
import type { Job, DocumentType } from '@/lib/types/database'

const schema = z.object({
  title:                z.string().min(1, 'Title is required'),
  client_id:            z.string().optional(),
  role_category:        z.string().optional(),
  location_country:     z.string().optional(),
  location_city:        z.string().optional(),
  contract_type:        z.enum(['permanent', 'contract', 'temporary', 'part_time']),
  vacancies:            z.number().min(1).default(1),
  salary_min:           z.number().optional(),
  salary_max:           z.number().optional(),
  salary_currency:      z.string().default('USD'),
  min_experience_years: z.number().optional(),
  nice_to_have:         z.string().optional(),
  job_description_full: z.string().optional(),
  status:               z.enum(['draft', 'open', 'on_hold', 'filled', 'cancelled']).default('open'),
  priority:             z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  assigned_recruiter_id: z.string().optional(),
  deadline_date:        z.string().optional(),
})

type FormData = z.infer<typeof schema>

const DOCUMENT_TYPES = Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[]

interface Recruiter { id: string; full_name: string }
interface Client { id: string; company_name: string }

interface Props {
  agencyId: string
  recruiterId: string
  initialClientId?: string
  initialData?: Job
  children?: React.ReactNode
  onCreated?: (jobId: string) => void
}

function TagInput({
  tags,
  onChange,
  placeholder,
}: {
  tags: string[]
  onChange: (tags: string[]) => void
  placeholder: string
}) {
  const [val, setVal] = useState('')

  function commit() {
    const t = val.trim().replace(/,$/, '')
    if (t && !tags.includes(t)) onChange([...tags, t])
    setVal('')
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1">
        {tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="gap-1 text-xs pr-1">
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((t) => t !== tag))}
              className="ml-0.5 rounded-full hover:bg-slate-300 p-0.5"
            >
              <X size={9} />
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit() }
            if (e.key === 'Backspace' && !val && tags.length > 0) onChange(tags.slice(0, -1))
          }}
          onBlur={() => val && commit()}
          placeholder={placeholder}
          className="h-8 text-sm flex-1"
        />
        <Button type="button" variant="outline" size="sm" className="h-8 px-2" onClick={commit}>
          <Plus size={13} />
        </Button>
      </div>
    </div>
  )
}

export function CreateJobModal({
  agencyId,
  recruiterId,
  initialClientId,
  initialData,
  children,
  onCreated,
}: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [recruiters, setRecruiters] = useState<Recruiter[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [skills, setSkills] = useState<string[]>(initialData?.required_skills ?? [])
  const [certs, setCerts] = useState<string[]>(initialData?.required_certifications ?? [])
  const [langs, setLangs] = useState<string[]>(initialData?.required_languages ?? [])
  const [docs, setDocs] = useState<DocumentType[]>(initialData?.documents_required ?? [])

  const isEdit = !!initialData

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as unknown as Resolver<FormData>,
    defaultValues: initialData ? {
      title:                initialData.title,
      client_id:            initialData.client_id ?? undefined,
      role_category:        initialData.role_category ?? undefined,
      location_country:     initialData.location_country ?? undefined,
      location_city:        initialData.location_city ?? undefined,
      contract_type:        initialData.contract_type,
      vacancies:            initialData.vacancies,
      salary_min:           initialData.salary_min ?? undefined,
      salary_max:           initialData.salary_max ?? undefined,
      salary_currency:      initialData.salary_currency,
      min_experience_years: initialData.min_experience_years ?? undefined,
      nice_to_have:         initialData.nice_to_have ?? undefined,
      job_description_full: initialData.job_description_full ?? undefined,
      status:               initialData.status,
      priority:             initialData.priority,
      assigned_recruiter_id: initialData.assigned_recruiter_id ?? undefined,
      deadline_date:        initialData.deadline_date ? initialData.deadline_date.slice(0, 10) : undefined,
    } : {
      contract_type: 'permanent',
      status:        'open',
      priority:      'medium',
      vacancies:     1,
      salary_currency: 'USD',
      client_id:     initialClientId,
    },
  })

  const clientId = watch('client_id')
  const status = watch('status')
  const priority = watch('priority')
  const contractType = watch('contract_type')

  // Fetch recruiters + clients when modal opens
  useEffect(() => {
    if (!open || !agencyId) return
    const supabase = createDynamicClient()

    supabase.from('recruiters').select('id,full_name').eq('agency_id', agencyId).eq('is_active', true)
      .then(({ data }) => setRecruiters((data ?? []) as Recruiter[]))

    supabase.from('clients').select('id,company_name').eq('agency_id', agencyId).order('company_name')
      .then(({ data }) => setClients((data ?? []) as Client[]))
  }, [open, agencyId])

  // Sync initialClientId into form when dropdown is available
  useEffect(() => {
    if (initialClientId && !isEdit) setValue('client_id', initialClientId)
  }, [initialClientId, isEdit, setValue])

  function toggleDoc(type: DocumentType) {
    setDocs((prev) =>
      prev.includes(type) ? prev.filter((d) => d !== type) : [...prev, type]
    )
  }

  async function onSubmit(data: FormData) {
    setSubmitting(true)
    const supabase = createDynamicClient()

    try {
      const payload = {
        agency_id:            agencyId,
        title:                data.title,
        client_id:            data.client_id || null,
        role_category:        data.role_category || null,
        location_country:     data.location_country || null,
        location_city:        data.location_city || null,
        contract_type:        data.contract_type,
        vacancies:            data.vacancies,
        salary_min:           data.salary_min ?? null,
        salary_max:           data.salary_max ?? null,
        salary_currency:      data.salary_currency,
        min_experience_years: data.min_experience_years ?? null,
        nice_to_have:         data.nice_to_have || null,
        job_description_full: data.job_description_full || null,
        status:               data.status,
        priority:             data.priority,
        assigned_recruiter_id: data.assigned_recruiter_id || null,
        deadline_date:        data.deadline_date || null,
        required_skills:       skills,
        required_certifications: certs,
        required_languages:    langs,
        documents_required:    docs,
      }

      let jobId: string

      if (isEdit) {
        const { error } = await supabase.from('jobs').update(payload).eq('id', initialData.id)
        if (error) throw new Error(error.message)
        jobId = initialData.id
      } else {
        const { data: job, error } = await supabase.from('jobs').insert(payload).select('id').single()
        if (error) throw new Error(error.message)
        jobId = (job as { id: string }).id
      }

      // Audit log
      await supabase.from('audit_log').insert({
        agency_id:   agencyId,
        actor_type:  'recruiter',
        actor_id:    recruiterId,
        action:      isEdit ? 'job_updated' : 'job_created',
        entity_type: 'job',
        entity_id:   jobId,
        details:     { title: data.title, status: data.status, priority: data.priority },
      })

      toast.success(isEdit ? 'Job updated' : 'Job created')
      setOpen(false)
      reset()
      onCreated?.(jobId)
      if (!isEdit) router.push(`/jobs/${jobId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={children ? (children as React.ReactElement) : (
          <Button className="gap-2">
            <Briefcase size={16} />
            {isEdit ? 'Edit Job' : 'Create Job'}
          </Button>
        )}
      />

      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" showCloseButton>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Job' : 'Create Job'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 mt-2">
          {/* Title + Category */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <Label htmlFor="title">Job Title <span className="text-red-500">*</span></Label>
              <Input id="title" {...register('title')} placeholder="Senior Civil Engineer" />
              {errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}
            </div>
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <Label htmlFor="role_category">Role Category</Label>
              <Input id="role_category" {...register('role_category')} placeholder="Engineering" />
            </div>
          </div>

          {/* Client */}
          <div className="space-y-1">
            <Label>Client</Label>
            <Select value={clientId || 'none'} onValueChange={(v) => v && setValue('client_id', v === 'none' ? undefined : v)}>
              <SelectTrigger><SelectValue placeholder="Select client…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No client</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.company_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="location_country">Country</Label>
              <Input id="location_country" {...register('location_country')} placeholder="UAE" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="location_city">City</Label>
              <Input id="location_city" {...register('location_city')} placeholder="Dubai" />
            </div>
          </div>

          {/* Contract type + Vacancies */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Contract Type <span className="text-red-500">*</span></Label>
              <Select value={contractType} onValueChange={(v) => v && setValue('contract_type', v as FormData['contract_type'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="permanent">Permanent</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="temporary">Temporary</SelectItem>
                  <SelectItem value="part_time">Part-time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="vacancies">Vacancies</Label>
              <Input id="vacancies" type="number" min={1} {...register('vacancies', { valueAsNumber: true })} />
            </div>
          </div>

          {/* Salary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="salary_currency">Currency</Label>
              <Input id="salary_currency" {...register('salary_currency')} placeholder="USD" maxLength={3} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="salary_min">Salary Min</Label>
              <Input id="salary_min" type="number" {...register('salary_min', { valueAsNumber: true })} placeholder="50000" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="salary_max">Salary Max</Label>
              <Input id="salary_max" type="number" {...register('salary_max', { valueAsNumber: true })} placeholder="80000" />
            </div>
          </div>

          {/* Min experience + Deadline */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="min_experience_years">Min Experience (years)</Label>
              <Input id="min_experience_years" type="number" min={0} {...register('min_experience_years', { valueAsNumber: true })} placeholder="3" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="deadline_date">Deadline</Label>
              <Input id="deadline_date" type="date" {...register('deadline_date')} />
            </div>
          </div>

          {/* Status + Priority + Recruiter */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => v && setValue('status', v as FormData['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="filled">Filled</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => v && setValue('priority', v as FormData['priority'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Assign Recruiter</Label>
              <Select
                value={watch('assigned_recruiter_id') || 'none'}
                onValueChange={(v) => v && setValue('assigned_recruiter_id', v === 'none' ? undefined : v)}
              >
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {recruiters.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Required Skills */}
          <div className="space-y-1">
            <Label>Required Skills</Label>
            <TagInput tags={skills} onChange={setSkills} placeholder="Add skill, press Enter…" />
          </div>

          {/* Required Certifications */}
          <div className="space-y-1">
            <Label>Required Certifications</Label>
            <TagInput tags={certs} onChange={setCerts} placeholder="Add certification…" />
          </div>

          {/* Required Languages */}
          <div className="space-y-1">
            <Label>Required Languages</Label>
            <TagInput tags={langs} onChange={setLangs} placeholder="Add language…" />
          </div>

          {/* Required Documents */}
          <div className="space-y-2">
            <Label>Required Documents</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
              {DOCUMENT_TYPES.map((type) => (
                <label key={type} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={docs.includes(type)}
                    onChange={() => toggleDoc(type)}
                    className="rounded"
                  />
                  <span className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>
                    {DOCUMENT_TYPE_LABELS[type]}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Nice to have */}
          <div className="space-y-1">
            <Label htmlFor="nice_to_have">Nice to Have</Label>
            <Input id="nice_to_have" {...register('nice_to_have')} placeholder="AWS certification, team lead experience…" />
          </div>

          {/* Full description */}
          <div className="space-y-1">
            <Label htmlFor="job_description_full">Job Description</Label>
            <Textarea
              id="job_description_full"
              {...register('job_description_full')}
              placeholder="Full job description, responsibilities, requirements…"
              rows={5}
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
              {submitting && <Loader2 size={14} className="animate-spin mr-2" />}
              {isEdit ? 'Save Changes' : 'Create Job'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
