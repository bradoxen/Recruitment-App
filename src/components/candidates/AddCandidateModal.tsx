'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Upload, Loader2 } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createDynamicClient } from '@/lib/supabase/client'
import { MAX_CV_SIZE_BYTES } from '@/lib/utils/constants'

const schema = z.object({
  full_name:        z.string().min(2, 'Name is required'),
  email:            z.string().email('Invalid email').or(z.literal('')).optional(),
  phone:            z.string().optional(),
  whatsapp_number:  z.string().optional(),
  nationality:      z.string().optional(),
  current_country:  z.string().optional(),
  current_city:     z.string().optional(),
  primary_role:     z.string().optional(),
  years_experience: z.number().min(0).max(60).optional(),
  source:           z.string().min(1, 'Source is required'),
})

type FormData = z.infer<typeof schema>

interface Props {
  agencyId: string
  recruiterId: string
  children: React.ReactNode
  onCreated?: () => void
}

const SOURCE_OPTIONS = [
  { value: 'manual_upload', label: 'Manual Upload' },
  { value: 'referral',      label: 'Referral' },
  { value: 'walk_in',       label: 'Walk-in' },
  { value: 'whatsapp',      label: 'WhatsApp' },
  { value: 'email',         label: 'Email' },
  { value: 'job_board',     label: 'Job Board' },
  { value: 'website_form',  label: 'Website Form' },
]

export function AddCandidateModal({ agencyId, recruiterId, children, onCreated }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [cvError, setCvError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { source: 'manual_upload' },
  })

  const sourceValue = watch('source')

  function handleCvChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setCvError('')
    if (file && file.size > MAX_CV_SIZE_BYTES) {
      setCvError('CV must be under 10 MB')
      return
    }
    setCvFile(file)
  }

  async function onSubmit(data: FormData) {
    setSubmitting(true)
    const supabase = createDynamicClient()

    try {
      // 1. Create candidate record
      const candidateInsert = {
        agency_id:        agencyId,
        full_name:        data.full_name,
        email:            data.email || null,
        phone:            data.phone || null,
        whatsapp_number:  data.whatsapp_number || null,
        nationality:      data.nationality || null,
        current_country:  data.current_country || null,
        current_city:     data.current_city || null,
        primary_role:     data.primary_role || null,
        years_experience: data.years_experience ?? null,
        source:           data.source,
        parse_status:     'pending' as const,
        current_status:   'active',
        assigned_recruiter_id: recruiterId,
        skills: [],
        languages: [],
        education: [],
        work_history: [],
        certifications: [],
        parse_warnings: [],
        tags: [],
        consent_data_processing: false,
        consent_marketing: false,
      }

      const { data: candidate, error: insertError } = await supabase
        .from('candidates')
        .insert(candidateInsert)
        .select('id')
        .single()

      if (insertError) throw new Error(insertError.message)
      const candidateId = candidate.id

      // 2. Upload CV if provided
      if (cvFile) {
        const timestamp = Date.now()
        const ext = cvFile.name.split('.').pop() ?? 'pdf'
        const path = `candidates/${candidateId}/cv_${timestamp}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('candidate-files')
          .upload(path, cvFile, { contentType: cvFile.type })

        if (uploadError) throw new Error(uploadError.message)

        const { data: urlData } = supabase.storage
          .from('candidate-files')
          .getPublicUrl(path)

        await supabase
          .from('candidates')
          .update({ cv_file_url: urlData.publicUrl, parse_status: 'pending' })
          .eq('id', candidateId)

        // 3. Trigger CV parsing in background
        fetch('/api/ai/parse-cv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateId, cvUrl: urlData.publicUrl }),
        }).catch(() => { /* parsing failure is non-blocking */ })
      }

      // 4. Write audit log
      await supabase.from('audit_log').insert({
        agency_id:   agencyId,
        actor_type:  'recruiter',
        actor_id:    recruiterId,
        action:      'candidate_created',
        entity_type: 'candidate',
        entity_id:   candidateId,
        details:     { source: data.source, has_cv: !!cvFile },
      })

      toast.success('Candidate added')
      setOpen(false)
      reset()
      setCvFile(null)
      onCreated?.()
      router.push(`/candidates/${candidateId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add candidate')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg" showCloseButton>
        <DialogHeader>
          <DialogTitle>Add Candidate</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {/* Name */}
          <div className="space-y-1">
            <Label htmlFor="full_name">Full Name <span className="text-red-500">*</span></Label>
            <Input id="full_name" {...register('full_name')} placeholder="Jane Smith" />
            {errors.full_name && <p className="text-xs text-red-500">{errors.full_name.message}</p>}
          </div>

          {/* Email + Phone */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register('email')} placeholder="jane@email.com" />
              {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...register('phone')} placeholder="+971 50 000 0000" />
            </div>
          </div>

          {/* WhatsApp */}
          <div className="space-y-1">
            <Label htmlFor="whatsapp_number">WhatsApp Number</Label>
            <Input id="whatsapp_number" {...register('whatsapp_number')} placeholder="+971 50 000 0000" />
          </div>

          {/* Nationality + Country + City */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="nationality">Nationality</Label>
              <Input id="nationality" {...register('nationality')} placeholder="Filipino" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="current_country">Country</Label>
              <Input id="current_country" {...register('current_country')} placeholder="UAE" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="current_city">City</Label>
              <Input id="current_city" {...register('current_city')} placeholder="Dubai" />
            </div>
          </div>

          {/* Role + Experience */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="primary_role">Primary Role</Label>
              <Input id="primary_role" {...register('primary_role')} placeholder="Civil Engineer" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="years_experience">Years Experience</Label>
              <Input id="years_experience" type="number" min={0} max={60} {...register('years_experience', { valueAsNumber: true })} placeholder="5" />
            </div>
          </div>

          {/* Source */}
          <div className="space-y-1">
            <Label>Source <span className="text-red-500">*</span></Label>
            <Select value={sourceValue} onValueChange={(v) => v && setValue('source', v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="How did they reach you?" />
              </SelectTrigger>
              <SelectContent>
                {SOURCE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.source && <p className="text-xs text-red-500">{errors.source.message}</p>}
          </div>

          {/* CV Upload */}
          <div className="space-y-1">
            <Label htmlFor="cv_file">CV / Resume (PDF, DOC — max 10 MB)</Label>
            <label
              htmlFor="cv_file"
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed cursor-pointer hover:bg-slate-50 transition-colors text-sm"
              style={{ borderColor: 'var(--brand-border)' }}
            >
              <Upload size={14} style={{ color: 'var(--brand-text-muted)' }} />
              <span style={{ color: 'var(--brand-text-muted)' }}>
                {cvFile ? cvFile.name : 'Click to upload CV'}
              </span>
              <input
                id="cv_file"
                type="file"
                accept=".pdf,.doc,.docx"
                className="sr-only"
                onChange={handleCvChange}
              />
            </label>
            {cvError && <p className="text-xs text-red-500">{cvError}</p>}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
              {submitting && <Loader2 size={14} className="animate-spin mr-2" />}
              Add Candidate
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
