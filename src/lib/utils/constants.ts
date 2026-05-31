import type { ApplicationStatus, ParseStatus, DocVerification, JobStatus, JobPriority, FollowUpStatus } from '@/lib/types/database'

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  screening: 'Screening',
  shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview Scheduled',
  interviewed: 'Interviewed',
  submitted_to_client: 'Submitted to Client',
  client_approved: 'Client Approved',
  offered: 'Offered',
  placed: 'Placed',
  rejected_by_recruiter: 'Rejected',
  rejected_by_client: 'Client Declined',
  withdrew: 'Withdrew',
  archived: 'Archived',
}

export const APPLICATION_STATUS_COLORS: Record<ApplicationStatus, string> = {
  applied: 'bg-slate-100 text-slate-700',
  screening: 'bg-blue-100 text-blue-700',
  shortlisted: 'bg-teal-100 text-teal-700',
  interview_scheduled: 'bg-purple-100 text-purple-700',
  interviewed: 'bg-indigo-100 text-indigo-700',
  submitted_to_client: 'bg-orange-100 text-orange-700',
  client_approved: 'bg-lime-100 text-lime-700',
  offered: 'bg-green-100 text-green-700',
  placed: 'bg-emerald-100 text-emerald-800 font-semibold',
  rejected_by_recruiter: 'bg-red-100 text-red-600',
  rejected_by_client: 'bg-red-100 text-red-600',
  withdrew: 'bg-slate-100 text-slate-500',
  archived: 'bg-slate-100 text-slate-400',
}

export const PARSE_STATUS_LABELS: Record<ParseStatus, string> = {
  pending: 'Pending',
  parsing: 'Parsing…',
  parsed: 'Parsed',
  failed: 'Failed',
  needs_review: 'Needs Review',
}

export const PARSE_STATUS_COLORS: Record<ParseStatus, string> = {
  pending: 'bg-slate-100 text-slate-600',
  parsing: 'bg-blue-100 text-blue-700',
  parsed: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  needs_review: 'bg-amber-100 text-amber-700',
}

export const DOC_VERIFICATION_LABELS: Record<DocVerification, string> = {
  unverified: 'Unverified',
  verified: 'Verified',
  rejected: 'Rejected',
  expired: 'Expired',
}

export const DOC_VERIFICATION_COLORS: Record<DocVerification, string> = {
  unverified: 'bg-slate-100 text-slate-600',
  verified: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  expired: 'bg-orange-100 text-orange-700',
}

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  draft: 'Draft',
  open: 'Open',
  on_hold: 'On Hold',
  filled: 'Filled',
  cancelled: 'Cancelled',
}

export const JOB_PRIORITY_COLORS: Record<JobPriority, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
}

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  cv: 'CV / Resume',
  passport: 'Passport',
  visa: 'Visa',
  certification: 'Certification',
  medical: 'Medical Certificate',
  police_clearance: 'Police Clearance',
  reference_letter: 'Reference Letter',
  education_certificate: 'Education Certificate',
  trade_certificate: 'Trade Certificate',
  safety_card: 'Safety Card',
  work_permit: 'Work Permit',
  driving_license: 'Driving License',
  photo: 'Photo',
  other: 'Other',
}

export const FOLLOW_UP_STATUS_LABELS: Record<FollowUpStatus, string> = {
  queued:    'Queued',
  sent:      'Sent',
  delivered: 'Delivered',
  read:      'Read',
  failed:    'Failed',
  replied:   'Replied',
}

export const FOLLOW_UP_STATUS_COLORS: Record<FollowUpStatus, string> = {
  queued:    'bg-slate-100 text-slate-600',
  sent:      'bg-blue-100 text-blue-700',
  delivered: 'bg-teal-100 text-teal-700',
  read:      'bg-green-100 text-green-700',
  failed:    'bg-red-100 text-red-600',
  replied:   'bg-emerald-100 text-emerald-800',
}

export const MAX_CV_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB
export const MAX_DOC_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB
