-- ============================================================
-- AI Recruitment Operations System — Initial Schema Migration
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query)
--
-- IMPORTANT: After running this, also run migration_002_fix_rls.sql
-- to add the missing RLS policies required for the app to function.
-- ============================================================

-- ============================================
-- ENUMS
-- ============================================

CREATE TYPE user_role AS ENUM ('admin', 'recruiter', 'viewer');

CREATE TYPE application_status AS ENUM (
  'applied', 'screening', 'shortlisted',
  'interview_scheduled', 'interviewed',
  'submitted_to_client', 'client_approved',
  'offered', 'placed',
  'rejected_by_recruiter', 'rejected_by_client', 'withdrew',
  'archived'
);

CREATE TYPE parse_status AS ENUM ('pending', 'parsing', 'parsed', 'failed', 'needs_review');

CREATE TYPE document_type AS ENUM (
  'cv', 'passport', 'visa', 'certification', 'medical',
  'police_clearance', 'reference_letter', 'education_certificate',
  'trade_certificate', 'safety_card', 'work_permit',
  'driving_license', 'photo', 'other'
);

CREATE TYPE doc_verification AS ENUM ('unverified', 'verified', 'rejected', 'expired');
CREATE TYPE follow_up_channel AS ENUM ('whatsapp', 'email', 'sms');
CREATE TYPE follow_up_direction AS ENUM ('outbound', 'inbound');
CREATE TYPE follow_up_status AS ENUM ('queued', 'sent', 'delivered', 'read', 'failed', 'replied');
CREATE TYPE interview_type AS ENUM ('phone_screen', 'video', 'in_person', 'client_interview');
CREATE TYPE interview_status AS ENUM ('scheduled', 'completed', 'no_show', 'cancelled', 'rescheduled');
CREATE TYPE interview_outcome AS ENUM ('advance', 'hold', 'decline');
CREATE TYPE job_status AS ENUM ('draft', 'open', 'on_hold', 'filled', 'cancelled');
CREATE TYPE job_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE contract_type AS ENUM ('permanent', 'contract', 'temporary', 'part_time');

-- ============================================
-- AGENCIES
-- ============================================

CREATE TABLE agencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  website TEXT,
  country TEXT,
  city TEXT,
  phone TEXT,
  email TEXT,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- RECRUITERS
-- ============================================

CREATE TABLE recruiters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  auth_user_id UUID UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  role user_role DEFAULT 'recruiter',
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- CLIENTS
-- ============================================

CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  industry TEXT,
  country TEXT,
  city TEXT,
  primary_contact_name TEXT,
  primary_contact_email TEXT,
  primary_contact_phone TEXT,
  secondary_contacts JSONB DEFAULT '[]',
  contract_terms TEXT,
  placement_fee_type TEXT DEFAULT 'percentage',
  placement_fee_value NUMERIC(10,2),
  payment_terms_days INTEGER DEFAULT 30,
  portal_access_enabled BOOLEAN DEFAULT false,
  portal_login_email TEXT,
  notes TEXT,
  logo_url TEXT,
  account_manager_id UUID REFERENCES recruiters(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- JOBS
-- ============================================

CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  role_category TEXT,
  location_country TEXT,
  location_city TEXT,
  vacancies INTEGER DEFAULT 1,
  salary_min NUMERIC(12,2),
  salary_max NUMERIC(12,2),
  salary_currency TEXT DEFAULT 'USD',
  contract_type contract_type DEFAULT 'permanent',
  required_skills JSONB DEFAULT '[]',
  required_certifications JSONB DEFAULT '[]',
  required_languages JSONB DEFAULT '[]',
  min_experience_years INTEGER,
  nice_to_have TEXT,
  job_description_full TEXT,
  documents_required JSONB DEFAULT '[]',
  status job_status DEFAULT 'open',
  priority job_priority DEFAULT 'medium',
  assigned_recruiter_id UUID REFERENCES recruiters(id),
  deadline_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- CANDIDATES
-- ============================================

CREATE TABLE candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  whatsapp_number TEXT,
  nationality TEXT,
  current_country TEXT,
  current_city TEXT,
  date_of_birth DATE,
  gender TEXT,
  years_experience INTEGER,
  primary_role TEXT,
  skills JSONB DEFAULT '[]',
  languages JSONB DEFAULT '[]',
  education JSONB DEFAULT '[]',
  work_history JSONB DEFAULT '[]',
  certifications JSONB DEFAULT '[]',
  work_authorization TEXT,
  expected_salary NUMERIC(12,2),
  salary_currency TEXT,
  availability_date DATE,
  notice_period TEXT,
  willing_to_relocate BOOLEAN,
  source TEXT,
  source_detail TEXT,
  cv_file_url TEXT,
  cv_raw_text TEXT,
  photo_url TEXT,
  ai_summary TEXT,
  ai_parse_data JSONB,
  parse_status parse_status DEFAULT 'pending',
  parse_warnings JSONB DEFAULT '[]',
  consent_data_processing BOOLEAN DEFAULT false,
  consent_data_processing_at TIMESTAMPTZ,
  consent_marketing BOOLEAN DEFAULT false,
  tags JSONB DEFAULT '[]',
  current_status TEXT DEFAULT 'new',
  assigned_recruiter_id UUID REFERENCES recruiters(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- APPLICATIONS
-- ============================================

CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  status application_status DEFAULT 'applied',
  status_changed_by UUID REFERENCES recruiters(id),
  status_changed_at TIMESTAMPTZ DEFAULT now(),
  ai_match_explanation TEXT,
  ai_suggested_strengths JSONB DEFAULT '[]',
  ai_suggested_gaps JSONB DEFAULT '[]',
  ai_clarifying_questions JSONB DEFAULT '[]',
  recruiter_notes TEXT,
  client_feedback TEXT,
  client_feedback_at TIMESTAMPTZ,
  is_ai_suggested BOOLEAN DEFAULT false,
  recruiter_confirmed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(candidate_id, job_id)
);

-- ============================================
-- DOCUMENTS
-- ============================================

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  document_type document_type NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT now(),
  expiry_date DATE,
  verification_status doc_verification DEFAULT 'unverified',
  verified_by UUID REFERENCES recruiters(id),
  verified_at TIMESTAMPTZ,
  notes TEXT
);

-- ============================================
-- FOLLOW-UPS
-- ============================================

CREATE TABLE follow_ups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id) ON DELETE SET NULL,
  channel follow_up_channel NOT NULL,
  direction follow_up_direction NOT NULL,
  template_id UUID,
  message_body TEXT NOT NULL,
  triggered_by UUID REFERENCES recruiters(id),
  ai_drafted BOOLEAN DEFAULT false,
  recruiter_approved BOOLEAN DEFAULT false,
  status follow_up_status DEFAULT 'queued',
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  provider_message_id TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- INTERVIEWS
-- ============================================

CREATE TABLE interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  interview_type interview_type NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  timezone TEXT DEFAULT 'UTC',
  meeting_link TEXT,
  location TEXT,
  interviewers JSONB DEFAULT '[]',
  status interview_status DEFAULT 'scheduled',
  recruiter_notes TEXT,
  interviewer_feedback TEXT,
  outcome interview_outcome,
  outcome_set_by UUID REFERENCES recruiters(id),
  reminder_sent_24h BOOLEAN DEFAULT false,
  reminder_sent_1h BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- MESSAGE TEMPLATES
-- ============================================

CREATE TABLE message_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  channel follow_up_channel NOT NULL,
  purpose TEXT,
  subject TEXT,
  body_template TEXT NOT NULL,
  whatsapp_template_name TEXT,
  whatsapp_template_status TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES recruiters(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- AUDIT LOG
-- ============================================

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  actor_type TEXT NOT NULL,
  actor_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  details JSONB DEFAULT '{}',
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- CONSENTS
-- ============================================

CREATE TABLE consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMPTZ DEFAULT now(),
  withdrawn_at TIMESTAMPTZ,
  ip_address TEXT,
  source TEXT
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_candidates_agency ON candidates(agency_id);
CREATE INDEX idx_candidates_email ON candidates(email);
CREATE INDEX idx_candidates_phone ON candidates(phone);
CREATE INDEX idx_candidates_parse_status ON candidates(parse_status);
CREATE INDEX idx_candidates_primary_role ON candidates(primary_role);
CREATE INDEX idx_candidates_status ON candidates(current_status);

CREATE INDEX idx_applications_candidate ON applications(candidate_id);
CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_agency ON applications(agency_id);

CREATE INDEX idx_jobs_agency ON jobs(agency_id);
CREATE INDEX idx_jobs_client ON jobs(client_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_category ON jobs(role_category);

CREATE INDEX idx_documents_candidate ON documents(candidate_id);
CREATE INDEX idx_documents_type ON documents(document_type);
CREATE INDEX idx_documents_expiry ON documents(expiry_date);

CREATE INDEX idx_follow_ups_candidate ON follow_ups(candidate_id);
CREATE INDEX idx_follow_ups_status ON follow_ups(status);

CREATE INDEX idx_interviews_candidate ON interviews(candidate_id);
CREATE INDEX idx_interviews_scheduled ON interviews(scheduled_at);
CREATE INDEX idx_interviews_status ON interviews(status);

CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_actor ON audit_log(actor_type, actor_id);
CREATE INDEX idx_audit_log_created ON audit_log(created_at);

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON agencies FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON recruiters FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON candidates FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON interviews FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON message_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiters ENABLE ROW LEVEL SECURITY;
ALTER TABLE agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;

-- Service role key (used by n8n and API routes) bypasses RLS automatically.
-- These policies allow authenticated recruiters to access their agency's data.

CREATE POLICY "recruiters can read own agency data" ON recruiters
  FOR SELECT USING (
    auth.uid() = auth_user_id OR
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON candidates
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON jobs
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON clients
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON applications
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON documents
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON follow_ups
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON interviews
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON audit_log
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "agency isolation" ON message_templates
  FOR ALL USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

-- ============================================
-- STORAGE BUCKETS (create manually in Supabase Dashboard → Storage)
-- ============================================
-- Create the following buckets. Do NOT use SQL for bucket creation —
-- use the Supabase dashboard or the management API.
--
-- 1. Name: "candidate-files"   Visibility: Private
--    Purpose: CVs and candidate documents
--    Path convention: candidates/{candidate_id}/cv_{timestamp}.pdf
--                     candidates/{candidate_id}/docs/{type}_{timestamp}.{ext}
--
-- 2. Name: "reports"           Visibility: Private
--    Purpose: Generated PDF shortlist reports
--    Path convention: reports/{job_id}/shortlist_{timestamp}.pdf
--
-- IMPORTANT: The bucket name is "candidate-files" (with a hyphen), NOT "candidates".
-- All app code uses "candidate-files". Do not create a "candidates" storage bucket.
