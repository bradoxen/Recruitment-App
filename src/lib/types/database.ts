// Auto-generated types matching the Supabase schema
// Update this file when the schema changes

export type UserRole = 'admin' | 'recruiter' | 'viewer'

export type ApplicationStatus =
  | 'applied'
  | 'screening'
  | 'shortlisted'
  | 'interview_scheduled'
  | 'interviewed'
  | 'submitted_to_client'
  | 'client_approved'
  | 'offered'
  | 'placed'
  | 'rejected_by_recruiter'
  | 'rejected_by_client'
  | 'withdrew'
  | 'archived'

export type ParseStatus = 'pending' | 'parsing' | 'parsed' | 'failed' | 'needs_review'

export type DocumentType =
  | 'cv'
  | 'passport'
  | 'visa'
  | 'certification'
  | 'medical'
  | 'police_clearance'
  | 'reference_letter'
  | 'education_certificate'
  | 'trade_certificate'
  | 'safety_card'
  | 'work_permit'
  | 'driving_license'
  | 'photo'
  | 'other'

export type DocVerification = 'unverified' | 'verified' | 'rejected' | 'expired'
export type FollowUpChannel = 'whatsapp' | 'email' | 'sms'
export type FollowUpDirection = 'outbound' | 'inbound'
export type FollowUpStatus = 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'replied'
export type InterviewType = 'phone_screen' | 'video' | 'in_person' | 'client_interview'
export type InterviewStatus = 'scheduled' | 'completed' | 'no_show' | 'cancelled' | 'rescheduled'
export type InterviewOutcome = 'advance' | 'hold' | 'decline'
export type JobStatus = 'draft' | 'open' | 'on_hold' | 'filled' | 'cancelled'
export type JobPriority = 'low' | 'medium' | 'high' | 'urgent'
export type ContractType = 'permanent' | 'contract' | 'temporary' | 'part_time'

// ── JSONB sub-types ──────────────────────────────────────────────────────────

export interface Language {
  language: string
  proficiency: string
}

export interface Education {
  degree: string
  institution: string
  year: string | null
}

export interface WorkHistory {
  title: string
  company: string
  start: string
  end: string
  summary: string
}

export interface Certification {
  name: string
  issuer: string
  year: string | null
  expiry: string | null
}

export interface Interviewer {
  name: string
  email: string
  role: string
}

export interface SecondaryContact {
  name: string
  email: string
  phone?: string
  role?: string
}

// ── TABLE TYPES ──────────────────────────────────────────────────────────────

export interface Agency {
  id: string
  name: string
  slug: string
  logo_url: string | null
  website: string | null
  country: string | null
  city: string | null
  phone: string | null
  email: string | null
  settings: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface Recruiter {
  id: string
  agency_id: string
  auth_user_id: string | null
  full_name: string
  email: string
  phone: string | null
  role: UserRole
  avatar_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  agency_id: string
  company_name: string
  industry: string | null
  country: string | null
  city: string | null
  website: string | null
  primary_contact_name: string | null
  primary_contact_email: string | null
  primary_contact_phone: string | null
  secondary_contacts: SecondaryContact[]
  contract_terms: string | null
  placement_fee_type: string
  placement_fee_value: number | null
  payment_terms_days: number
  portal_access_enabled: boolean
  portal_login_email: string | null
  notes: string | null
  logo_url: string | null
  account_manager_id: string | null
  created_at: string
  updated_at: string
}

export interface Job {
  id: string
  agency_id: string
  client_id: string | null
  title: string
  role_category: string | null
  location_country: string | null
  location_city: string | null
  vacancies: number
  salary_min: number | null
  salary_max: number | null
  salary_currency: string
  contract_type: ContractType
  required_skills: string[]
  required_certifications: string[]
  required_languages: string[]
  min_experience_years: number | null
  nice_to_have: string | null
  job_description_full: string | null
  documents_required: DocumentType[]
  status: JobStatus
  priority: JobPriority
  assigned_recruiter_id: string | null
  deadline_date: string | null
  created_at: string
  updated_at: string
  // joined fields
  client?: Client
  assigned_recruiter?: Recruiter
}

export interface Candidate {
  id: string
  agency_id: string
  full_name: string
  first_name: string | null
  last_name: string | null
  email: string | null
  phone: string | null
  whatsapp_number: string | null
  nationality: string | null
  current_country: string | null
  current_city: string | null
  date_of_birth: string | null
  gender: string | null
  years_experience: number | null
  primary_role: string | null
  skills: string[]
  languages: Language[]
  education: Education[]
  work_history: WorkHistory[]
  certifications: Certification[]
  work_authorization: string | null
  expected_salary: number | null
  salary_currency: string | null
  availability_date: string | null
  notice_period: string | null
  willing_to_relocate: boolean | null
  source: string | null
  source_detail: string | null
  cv_file_url: string | null
  cv_raw_text: string | null
  photo_url: string | null
  ai_summary: string | null
  ai_parse_data: Record<string, unknown> | null
  parse_status: ParseStatus
  parse_warnings: string[]
  consent_data_processing: boolean
  consent_data_processing_at: string | null
  consent_marketing: boolean
  tags: string[]
  current_status: string
  assigned_recruiter_id: string | null
  created_at: string
  updated_at: string
  // joined fields
  assigned_recruiter?: Recruiter
}

export interface Application {
  id: string
  agency_id: string
  candidate_id: string
  job_id: string
  status: ApplicationStatus
  status_changed_by: string | null
  status_changed_at: string
  ai_match_explanation: string | null
  ai_suggested_strengths: string[]
  ai_suggested_gaps: string[]
  ai_clarifying_questions: string[]
  recruiter_notes: string | null
  client_feedback: string | null
  client_feedback_at: string | null
  is_ai_suggested: boolean
  recruiter_confirmed: boolean
  created_at: string
  updated_at: string
  // joined fields
  candidate?: Candidate
  job?: Job
  status_changed_by_recruiter?: Recruiter
}

export interface Document {
  id: string
  agency_id: string
  candidate_id: string
  document_type: DocumentType
  file_url: string
  file_name: string | null
  file_size: number | null
  mime_type: string | null
  uploaded_at: string
  expiry_date: string | null
  verification_status: DocVerification
  verified_by: string | null
  verified_at: string | null
  notes: string | null
}

export interface FollowUp {
  id: string
  agency_id: string
  candidate_id: string
  application_id: string | null
  channel: FollowUpChannel
  direction: FollowUpDirection
  template_id: string | null
  message_body: string
  triggered_by: string | null
  ai_drafted: boolean
  recruiter_approved: boolean
  status: FollowUpStatus
  sent_at: string | null
  delivered_at: string | null
  read_at: string | null
  replied_at: string | null
  provider_message_id: string | null
  error_message: string | null
  created_at: string
  // joined fields
  candidate?: Candidate
  triggered_by_recruiter?: Recruiter
}

export interface Interview {
  id: string
  agency_id: string
  application_id: string
  candidate_id: string
  job_id: string
  client_id: string | null
  interview_type: InterviewType
  scheduled_at: string
  duration_minutes: number
  timezone: string
  meeting_link: string | null
  location: string | null
  interviewers: Interviewer[]
  status: InterviewStatus
  recruiter_notes: string | null
  interviewer_feedback: string | null
  outcome: InterviewOutcome | null
  outcome_set_by: string | null
  reminder_sent_24h: boolean
  reminder_sent_1h: boolean
  created_at: string
  updated_at: string
  // joined fields
  candidate?: Candidate
  job?: Job
  client?: Client
}

export interface MessageTemplate {
  id: string
  agency_id: string
  name: string
  channel: FollowUpChannel
  purpose: string | null
  subject: string | null
  body_template: string
  whatsapp_template_name: string | null
  whatsapp_template_status: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface AuditLog {
  id: string
  agency_id: string
  actor_type: 'recruiter' | 'system' | 'ai' | 'candidate' | 'client'
  actor_id: string | null
  action: string
  entity_type: string
  entity_id: string
  details: Record<string, unknown>
  ip_address: string | null
  created_at: string
}

export interface Consent {
  id: string
  candidate_id: string
  consent_type: 'data_processing' | 'marketing' | 'ai_processing' | 'data_sharing'
  granted: boolean
  granted_at: string
  withdrawn_at: string | null
  ip_address: string | null
  source: string | null
}

// ── DATABASE TYPE (for Supabase client generic) ──────────────────────────────
// Insert types use Partial so all fields are optional at the type level.
// The DB itself enforces NOT NULL constraints at runtime.

export type Database = {
  public: {
    Tables: {
      agencies:          { Row: Agency;           Insert: Partial<Agency>;           Update: Partial<Agency> }
      recruiters:        { Row: Recruiter;         Insert: Partial<Recruiter>;        Update: Partial<Recruiter> }
      clients:           { Row: Client;            Insert: Partial<Client>;           Update: Partial<Client> }
      jobs:              { Row: Job;               Insert: Partial<Job>;              Update: Partial<Job> }
      candidates:        { Row: Candidate;         Insert: Partial<Candidate>;        Update: Partial<Candidate> }
      applications:      { Row: Application;       Insert: Partial<Application>;      Update: Partial<Application> }
      documents:         { Row: Document;          Insert: Partial<Document>;         Update: Partial<Document> }
      follow_ups:        { Row: FollowUp;          Insert: Partial<FollowUp>;         Update: Partial<FollowUp> }
      interviews:        { Row: Interview;         Insert: Partial<Interview>;        Update: Partial<Interview> }
      message_templates: { Row: MessageTemplate;   Insert: Partial<MessageTemplate>;  Update: Partial<MessageTemplate> }
      audit_log:         { Row: AuditLog;          Insert: Partial<AuditLog>;         Update: never }
      consents:          { Row: Consent;           Insert: Partial<Consent>;          Update: Partial<Consent> }
    }
  }
}
