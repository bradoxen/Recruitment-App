'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, UserPlus, Shield, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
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
import { createDynamicClient } from '@/lib/supabase/client'
import type { Agency, Recruiter, UserRole } from '@/lib/types/database'

// ── Agency settings ──────────────────────────────────────────────────────────

const agencySchema = z.object({
  name:     z.string().min(1, 'Agency name is required'),
  email:    z.string().email('Invalid email').or(z.literal('')).optional(),
  phone:    z.string().optional(),
  country:  z.string().optional(),
  city:     z.string().optional(),
  website:  z.string().url('Invalid URL').or(z.literal('')).optional(),
  logo_url: z.string().url('Invalid URL').or(z.literal('')).optional(),
})
type AgencyForm = z.infer<typeof agencySchema>

function AgencyTab({ agency }: { agency: Agency }) {
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<AgencyForm>({
    resolver: zodResolver(agencySchema) as unknown as Resolver<AgencyForm>,
    defaultValues: {
      name:     agency.name ?? '',
      email:    agency.email ?? '',
      phone:    agency.phone ?? '',
      country:  agency.country ?? '',
      city:     agency.city ?? '',
      website:  agency.website ?? '',
      logo_url: agency.logo_url ?? '',
    },
  })

  async function onSubmit(data: AgencyForm) {
    setSaving(true)
    const supabase = createDynamicClient()
    const { error } = await supabase
      .from('agencies')
      .update({ name: data.name, email: data.email || null, phone: data.phone || null, country: data.country || null, city: data.city || null, website: data.website || null, logo_url: data.logo_url || null, updated_at: new Date().toISOString() })
      .eq('id', agency.id)
    if (error) { toast.error('Failed to save. Please try again.') } else { toast.success('Agency settings saved') }
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 max-w-lg">
      <div className="space-y-1">
        <Label htmlFor="ag-name">Agency Name <span className="text-red-500">*</span></Label>
        <Input id="ag-name" {...register('name')} className="h-9" />
        {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="ag-email">Email</Label>
          <Input id="ag-email" type="email" {...register('email')} className="h-9" />
          {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="ag-phone">Phone</Label>
          <Input id="ag-phone" {...register('phone')} placeholder="+1 555 000 0000" className="h-9" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="ag-country">Country</Label>
          <Input id="ag-country" {...register('country')} className="h-9" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ag-city">City</Label>
          <Input id="ag-city" {...register('city')} className="h-9" />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="ag-website">Website</Label>
        <Input id="ag-website" {...register('website')} placeholder="https://youragency.com" className="h-9" />
        {errors.website && <p className="text-xs text-red-500">{errors.website.message}</p>}
      </div>
      <div className="space-y-1">
        <Label htmlFor="ag-logo">Logo URL</Label>
        <Input id="ag-logo" {...register('logo_url')} placeholder="https://..." className="h-9" />
        {errors.logo_url && <p className="text-xs text-red-500">{errors.logo_url.message}</p>}
        <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>Direct image URL (PNG/SVG)</p>
      </div>
      <Button type="submit" disabled={saving} className="gap-1.5">
        {saving && <Loader2 size={13} className="animate-spin" />}
        Save Agency Settings
      </Button>
    </form>
  )
}

// ── Recruiters (admin only) ──────────────────────────────────────────────────

const inviteSchema = z.object({
  full_name: z.string().min(2, 'Name is required'),
  email:     z.string().email('Valid email required'),
  role:      z.enum(['admin', 'recruiter', 'viewer']).default('recruiter'),
})
type InviteForm = z.infer<typeof inviteSchema>

const ROLE_COLORS: Record<UserRole, string> = {
  admin:     'bg-purple-100 text-purple-700',
  recruiter: 'bg-teal-100 text-teal-700',
  viewer:    'bg-slate-100 text-slate-600',
}

function RecruitersTab({ currentRecruiter, agencyId }: { currentRecruiter: Recruiter; agencyId: string }) {
  const [recruiters, setRecruiters] = useState<Recruiter[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [showInvite, setShowInvite] = useState(false)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema) as unknown as Resolver<InviteForm>,
    defaultValues: { role: 'recruiter' },
  })

  async function load() {
    const supabase = createDynamicClient()
    const { data } = await supabase.from('recruiters').select('*').eq('agency_id', agencyId).order('full_name')
    if (data) setRecruiters(data as Recruiter[])
    setLoadingList(false)
  }

  useEffect(() => { load() }, [agencyId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function onInvite(data: InviteForm) {
    setSaving(true)
    const supabase = createDynamicClient()
    const { error } = await supabase.from('recruiters').insert({ agency_id: agencyId, full_name: data.full_name, email: data.email, role: data.role, is_active: true })
    if (error) { toast.error('Failed to add recruiter. Email may already be in use.') }
    else { toast.success(`${data.full_name} added. Send them their login credentials separately.`); reset(); setShowInvite(false); load() }
    setSaving(false)
  }

  async function toggleActive(rec: Recruiter) {
    if (rec.id === currentRecruiter.id) { toast.error("You can't deactivate your own account."); return }
    setTogglingId(rec.id)
    const supabase = createDynamicClient()
    await supabase.from('recruiters').update({ is_active: !rec.is_active }).eq('id', rec.id)
    setRecruiters((prev) => prev.map((r) => r.id === rec.id ? { ...r, is_active: !r.is_active } : r))
    setTogglingId(null)
  }

  async function updateRole(recId: string, newRole: UserRole) {
    if (recId === currentRecruiter.id) { toast.error("You can't change your own role."); return }
    const supabase = createDynamicClient()
    await supabase.from('recruiters').update({ role: newRole }).eq('id', recId)
    setRecruiters((prev) => prev.map((r) => r.id === recId ? { ...r, role: newRole } : r))
    toast.success('Role updated')
  }

  if (currentRecruiter.role !== 'admin') {
    return (
      <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200">
        <Shield size={18} className="text-amber-600 mt-0.5 shrink-0" />
        <p className="text-sm text-amber-800">Only admins can manage team members.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
          {recruiters.length} team member{recruiters.length !== 1 ? 's' : ''}
        </p>
        <Button size="sm" className="gap-1.5" onClick={() => setShowInvite((v) => !v)}>
          <UserPlus size={14} />
          Add Recruiter
        </Button>
      </div>

      {showInvite && (
        <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--brand-border)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--brand-text-primary)' }}>Add New Team Member</p>
          <form onSubmit={handleSubmit(onInvite)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Full Name <span className="text-red-500">*</span></Label>
                <Input {...register('full_name')} placeholder="Jane Smith" className="h-9" />
                {errors.full_name && <p className="text-xs text-red-500">{errors.full_name.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Email <span className="text-red-500">*</span></Label>
                <Input type="email" {...register('email')} placeholder="jane@agency.com" className="h-9" />
                {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
              </div>
            </div>
            <div className="space-y-1 w-40">
              <Label>Role</Label>
              <Select value={watch('role')} onValueChange={(v) => { if (v) setValue('role', v as UserRole) }}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="recruiter">Recruiter</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
                {saving && <Loader2 size={12} className="animate-spin" />}
                Add Member
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => { setShowInvite(false); reset() }}>Cancel</Button>
            </div>
          </form>
        </div>
      )}

      {loadingList ? (
        <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>Loading team…</p>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--brand-border)' }}>
          {recruiters.map((rec) => (
            <div key={rec.id} className="flex items-center gap-3 px-4 py-3 border-b last:border-b-0" style={{ borderColor: 'var(--brand-border)' }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0" style={{ background: 'var(--brand-accent)' }}>
                {rec.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium" style={{ color: 'var(--brand-text-primary)' }}>
                    {rec.full_name}
                    {rec.id === currentRecruiter.id && <span className="ml-1.5 text-xs" style={{ color: 'var(--brand-text-muted)' }}>(you)</span>}
                  </span>
                  {!rec.is_active && <span className="text-xs px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">Inactive</span>}
                </div>
                <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>{rec.email}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Select value={rec.role} onValueChange={(v) => { if (v) updateRole(rec.id, v as UserRole) }}>
                  <SelectTrigger size="sm" className="w-28 h-7">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${ROLE_COLORS[rec.role]}`}>{rec.role}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recruiter">Recruiter</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="sm" className="h-7 text-xs" disabled={togglingId === rec.id || rec.id === currentRecruiter.id} onClick={() => toggleActive(rec)}>
                  {rec.is_active ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Notifications placeholder ────────────────────────────────────────────────

function NotificationsTab() {
  return (
    <div className="space-y-4 max-w-lg">
      <div className="rounded-lg border bg-amber-50 border-amber-200 px-4 py-3 text-sm text-amber-800">
        Email and WhatsApp notification preferences coming soon.
      </div>
      {['Daily digest email', 'New candidate notifications', 'Interview reminders', 'Document expiry alerts'].map((label) => (
        <label key={label} className="flex items-center gap-3 opacity-50 cursor-not-allowed">
          <input type="checkbox" disabled className="rounded" />
          <span className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>{label}</span>
        </label>
      ))}
    </div>
  )
}

// ── Danger Zone ──────────────────────────────────────────────────────────────

function DangerZoneTab({ currentRecruiter, agencyName }: { currentRecruiter: Recruiter; agencyName: string }) {
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteInput, setDeleteInput] = useState('')

  if (currentRecruiter.role !== 'admin') {
    return (
      <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200">
        <Shield size={18} className="text-amber-600 mt-0.5 shrink-0" />
        <p className="text-sm text-amber-800">Only admins can access the danger zone.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 max-w-lg">
      <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--brand-border)' }}>
        <p className="text-sm font-semibold" style={{ color: 'var(--brand-text-primary)' }}>Export All Data</p>
        <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>Download all candidates, applications, and audit logs.</p>
        <Button variant="outline" size="sm" onClick={() => toast.info('Data export functionality coming soon.')}>Export All Data</Button>
      </div>

      <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-2">
        <div className="flex items-start gap-2">
          <AlertTriangle size={16} className="text-red-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-800">Delete All Candidates</p>
            <p className="text-xs text-red-700 mt-0.5">Permanently deletes all candidate records. This cannot be undone.</p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="border-red-300 text-red-700 hover:bg-red-100" onClick={() => setDeleteConfirmOpen(true)}>
          Delete All Candidates
        </Button>
      </div>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all candidates?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes all candidates and their data. Type <strong>{agencyName}</strong> to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="px-1 pb-2">
            <Input value={deleteInput} onChange={(e) => setDeleteInput(e.target.value)} placeholder={agencyName} className="h-9" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setDeleteConfirmOpen(false); setDeleteInput('') }}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteInput !== agencyName}
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => { setDeleteConfirmOpen(false); setDeleteInput(''); toast.info('This is a demo — deletion is disabled.') }}
            >
              Delete All Candidates
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [agency, setAgency] = useState<Agency | null>(null)
  const [currentRecruiter, setCurrentRecruiter] = useState<Recruiter | null>(null)
  const [loading, setLoading] = useState(true)
  const [setupError, setSetupError] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createDynamicClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { setSetupError('Not authenticated'); setLoading(false); return }

      async function load() {
        // Primary lookup by auth_user_id
        let { data: rec } = await supabase.from('recruiters').select('*').eq('auth_user_id', user!.id).maybeSingle()

        // Email fallback
        if (!rec && user!.email) {
          const { data: byEmail } = await supabase.from('recruiters').select('*').eq('email', user!.email).maybeSingle()
          if (byEmail) {
            rec = byEmail
            // Auto-link so future loads use auth_user_id directly
            createDynamicClient().from('recruiters').update({ auth_user_id: user!.id }).eq('id', (byEmail as Recruiter).id).then(() => {})
          }
        }

        if (!rec) {
          setSetupError(`No recruiter profile found for ${user!.email ?? user!.id}. Run npm run seed -- --force to create demo data.`)
          setLoading(false)
          return
        }

        setCurrentRecruiter(rec as Recruiter)
        const { data: ag } = await supabase.from('agencies').select('*').eq('id', (rec as Recruiter).agency_id).maybeSingle()
        if (ag) setAgency(ag as Agency)
        setLoading(false)
      }

      load()
    })
  }, [])

  if (loading) {
    return (
      <div>
        <h1 className="text-xl font-bold mb-6" style={{ color: 'var(--brand-text-primary)' }}>Settings</h1>
        <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>Loading…</p>
      </div>
    )
  }

  if (setupError || !agency || !currentRecruiter) {
    return (
      <div>
        <h1 className="text-xl font-bold mb-4" style={{ color: 'var(--brand-text-primary)' }}>Settings</h1>
        <div className="rounded-xl border bg-amber-50 border-amber-200 p-6 max-w-lg">
          <p className="font-semibold text-amber-900 mb-1">Account not configured</p>
          <p className="text-sm text-amber-800">
            {setupError ?? 'Unable to load recruiter profile.'}{' '}
            Run <code className="bg-amber-100 px-1 rounded">npm run seed -- --force</code> to set up demo data.
          </p>
        </div>
      </div>
    )
  }

  const isAdmin = currentRecruiter.role === 'admin'

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--brand-text-primary)' }}>Settings</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>Manage your agency configuration and team.</p>
      </div>

      <Tabs defaultValue="agency">
        <TabsList className="mb-6">
          <TabsTrigger value="agency">Agency</TabsTrigger>
          {isAdmin && <TabsTrigger value="team">Team</TabsTrigger>}
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          {isAdmin && <TabsTrigger value="danger">Danger Zone</TabsTrigger>}
        </TabsList>

        <TabsContent value="agency">
          <div className="rounded-xl border bg-white p-6" style={{ borderColor: 'var(--brand-border)' }}>
            <h2 className="text-base font-semibold mb-5" style={{ color: 'var(--brand-text-primary)' }}>Agency Information</h2>
            <AgencyTab agency={agency} />
          </div>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="team">
            <div className="rounded-xl border bg-white p-6" style={{ borderColor: 'var(--brand-border)' }}>
              <h2 className="text-base font-semibold mb-5" style={{ color: 'var(--brand-text-primary)' }}>Team Members</h2>
              <RecruitersTab currentRecruiter={currentRecruiter} agencyId={agency.id} />
            </div>
          </TabsContent>
        )}

        <TabsContent value="notifications">
          <div className="rounded-xl border bg-white p-6" style={{ borderColor: 'var(--brand-border)' }}>
            <h2 className="text-base font-semibold mb-5" style={{ color: 'var(--brand-text-primary)' }}>Notification Preferences</h2>
            <NotificationsTab />
          </div>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="danger">
            <div className="rounded-xl border bg-white p-6" style={{ borderColor: 'var(--brand-border)' }}>
              <h2 className="text-base font-semibold mb-5" style={{ color: 'var(--brand-text-primary)' }}>Danger Zone</h2>
              <DangerZoneTab currentRecruiter={currentRecruiter} agencyName={agency.name} />
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
