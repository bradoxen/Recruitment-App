'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Building2 } from 'lucide-react'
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
import { createDynamicClient } from '@/lib/supabase/client'

const schema = z.object({
  company_name:           z.string().min(1, 'Company name is required'),
  industry:               z.string().optional(),
  country:                z.string().optional(),
  city:                   z.string().optional(),
  website:                z.string().optional(),
  primary_contact_name:   z.string().optional(),
  primary_contact_email:  z.string().email('Invalid email').or(z.literal('')).optional(),
  primary_contact_phone:  z.string().optional(),
  placement_fee_type:     z.enum(['percentage', 'flat_fee', 'monthly_retainer']).default('percentage'),
  placement_fee_value:    z.number().optional(),
  payment_terms_days:     z.number().default(30),
  notes:                  z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  agencyId: string
  recruiterId: string
  children?: React.ReactNode
  onCreated?: () => void
}

export function AddClientModal({ agencyId, recruiterId, children, onCreated }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as unknown as Resolver<FormData>,
    defaultValues: { placement_fee_type: 'percentage', payment_terms_days: 30 },
  })

  const feeType = watch('placement_fee_type')

  async function onSubmit(data: FormData) {
    setSubmitting(true)
    const supabase = createDynamicClient()

    try {
      const payload = {
        agency_id:              agencyId,
        company_name:           data.company_name,
        industry:               data.industry || null,
        country:                data.country || null,
        city:                   data.city || null,
        website:                data.website || null,
        primary_contact_name:   data.primary_contact_name || null,
        primary_contact_email:  data.primary_contact_email || null,
        primary_contact_phone:  data.primary_contact_phone || null,
        placement_fee_type:     data.placement_fee_type,
        placement_fee_value:    data.placement_fee_value ?? null,
        payment_terms_days:     data.payment_terms_days,
        notes:                  data.notes || null,
        secondary_contacts:     [],
        portal_access_enabled:  false,
      }

      const { data: client, error } = await supabase
        .from('clients')
        .insert(payload)
        .select('id')
        .single()

      if (error) throw new Error(error.message)
      const clientId = (client as { id: string }).id

      await supabase.from('audit_log').insert({
        agency_id:   agencyId,
        actor_type:  'recruiter',
        actor_id:    recruiterId,
        action:      'client_created',
        entity_type: 'client',
        entity_id:   clientId,
        details:     { company_name: data.company_name },
      })

      toast.success('Client added')
      setOpen(false)
      reset()
      onCreated?.()
      router.push(`/clients/${clientId}`)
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
            <Building2 size={16} />
            Add Client
          </Button>
        )}
      />

      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto" showCloseButton>
        <DialogHeader>
          <DialogTitle>Add Client</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {/* Company name */}
          <div className="space-y-1">
            <Label htmlFor="company_name">Company Name <span className="text-red-500">*</span></Label>
            <Input id="company_name" {...register('company_name')} placeholder="Acme Construction LLC" />
            {errors.company_name && <p className="text-xs text-red-500">{errors.company_name.message}</p>}
          </div>

          {/* Industry + Website */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="industry">Industry</Label>
              <Input id="industry" {...register('industry')} placeholder="Construction" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="website">Website</Label>
              <Input id="website" {...register('website')} placeholder="https://acme.com" />
            </div>
          </div>

          {/* Country + City */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="country">Country</Label>
              <Input id="country" {...register('country')} placeholder="UAE" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="city">City</Label>
              <Input id="city" {...register('city')} placeholder="Dubai" />
            </div>
          </div>

          {/* Primary contact */}
          <div className="space-y-1">
            <Label htmlFor="primary_contact_name">Primary Contact Name</Label>
            <Input id="primary_contact_name" {...register('primary_contact_name')} placeholder="John Smith" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="primary_contact_email">Contact Email</Label>
              <Input id="primary_contact_email" type="email" {...register('primary_contact_email')} placeholder="john@acme.com" />
              {errors.primary_contact_email && <p className="text-xs text-red-500">{errors.primary_contact_email.message}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="primary_contact_phone">Contact Phone</Label>
              <Input id="primary_contact_phone" {...register('primary_contact_phone')} placeholder="+971 50 000 0000" />
            </div>
          </div>

          {/* Fee structure */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Fee Type</Label>
              <Select value={feeType} onValueChange={(v) => v && setValue('placement_fee_type', v as FormData['placement_fee_type'])}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="flat_fee">Flat Fee</SelectItem>
                  <SelectItem value="monthly_retainer">Retainer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="placement_fee_value">
                {feeType === 'percentage' ? 'Fee %' : 'Fee Amount'}
              </Label>
              <Input id="placement_fee_value" type="number" min={0} step="0.01" {...register('placement_fee_value', { valueAsNumber: true })} placeholder={feeType === 'percentage' ? '15' : '5000'} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="payment_terms_days">Payment Terms (days)</Label>
              <Input id="payment_terms_days" type="number" min={0} {...register('payment_terms_days', { valueAsNumber: true })} />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" {...register('notes')} placeholder="Contract terms, special requirements…" rows={3} />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
              {submitting && <Loader2 size={14} className="animate-spin mr-2" />}
              Add Client
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
