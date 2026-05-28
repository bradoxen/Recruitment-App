# AI Recruitment Operations System — Full Build Prompt for Claude Code

## PROJECT OVERVIEW

Build a complete AI Recruitment Operations System for staffing/recruitment agencies.
The system has 3 layers:

1. **Database** — Supabase (Postgres + Auth + Storage + Row Level Security)
2. **Automation** — n8n (self-hosted, workflows connected via webhooks)
3. **Web Application** — Next.js 14+ App Router with TypeScript, Tailwind CSS, shadcn/ui

**AI Provider:** OpenAI (GPT-4o for parsing/reports, GPT-4o-mini for follow-ups/digests)

**Critical Compliance Rule:** The AI NEVER rejects, ranks, scores, or auto-decides on candidates.
AI only assists, summarizes, organizes, and prepares — humans (recruiters) make every decision.
Every status change must be tied to a `recruiter_id`. The system must make it physically
impossible for AI to advance or reject a candidate without a recruiter action.

---

## STEP 1: SUPABASE DATABASE SCHEMA

Create all tables with proper relationships, indexes, and Row Level Security.
Run this as a Supabase SQL migration.

```sql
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
-- AGENCIES (for multi-tenant support later)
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
-- RECRUITERS (agency team members)
-- ============================================

CREATE TABLE recruiters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  auth_user_id UUID UNIQUE, -- links to Supabase Auth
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
-- CLIENTS (companies that hire through the agency)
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
  placement_fee_type TEXT DEFAULT 'percentage', -- 'percentage' or 'flat'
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
  role_category TEXT, -- 'healthcare', 'construction', 'IT', 'warehouse', etc.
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
  documents_required JSONB DEFAULT '[]', -- list of document_type values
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
  languages JSONB DEFAULT '[]', -- [{language, proficiency}]
  education JSONB DEFAULT '[]', -- [{degree, institution, year}]
  work_history JSONB DEFAULT '[]', -- [{title, company, start, end, summary}]
  certifications JSONB DEFAULT '[]', -- [{name, issuer, year, expiry}]
  work_authorization TEXT,
  expected_salary NUMERIC(12,2),
  salary_currency TEXT,
  availability_date DATE,
  notice_period TEXT,
  willing_to_relocate BOOLEAN,
  source TEXT, -- 'web_form', 'whatsapp', 'email', 'referral', 'job_board', 'walk_in'
  source_detail TEXT, -- specific job board name, referrer name, etc.
  cv_file_url TEXT,
  cv_raw_text TEXT,
  photo_url TEXT,
  ai_summary TEXT,
  ai_parse_data JSONB, -- full parsed JSON from OpenAI
  parse_status parse_status DEFAULT 'pending',
  parse_warnings JSONB DEFAULT '[]',
  consent_data_processing BOOLEAN DEFAULT false,
  consent_data_processing_at TIMESTAMPTZ,
  consent_marketing BOOLEAN DEFAULT false,
  tags JSONB DEFAULT '[]',
  current_status TEXT DEFAULT 'new', -- free text for recruiter
  assigned_recruiter_id UUID REFERENCES recruiters(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- APPLICATIONS (candidate applied to a job)
-- ============================================

CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  status application_status DEFAULT 'applied',
  status_changed_by UUID REFERENCES recruiters(id), -- NEVER null for human decisions
  status_changed_at TIMESTAMPTZ DEFAULT now(),
  ai_match_explanation TEXT, -- narrative, NOT a score
  ai_suggested_strengths JSONB DEFAULT '[]',
  ai_suggested_gaps JSONB DEFAULT '[]',
  ai_clarifying_questions JSONB DEFAULT '[]',
  recruiter_notes TEXT,
  client_feedback TEXT,
  client_feedback_at TIMESTAMPTZ,
  is_ai_suggested BOOLEAN DEFAULT false, -- true if AI suggested this match
  recruiter_confirmed BOOLEAN DEFAULT false, -- must be true before advancing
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
-- FOLLOW-UPS (messages sent/received)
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
  triggered_by UUID REFERENCES recruiters(id), -- null only for auto-acknowledgments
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
  interviewers JSONB DEFAULT '[]', -- [{name, email, role}]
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
  purpose TEXT, -- 'application_received', 'document_request', 'interview_invite', etc.
  subject TEXT, -- for email
  body_template TEXT NOT NULL, -- with {{variable}} placeholders
  whatsapp_template_name TEXT, -- approved Meta template name
  whatsapp_template_status TEXT, -- 'approved', 'pending', 'rejected'
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES recruiters(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- AUDIT LOG (compliance critical)
-- ============================================

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  actor_type TEXT NOT NULL, -- 'recruiter', 'system', 'ai', 'candidate', 'client'
  actor_id TEXT, -- recruiter UUID, 'system', 'openai', candidate UUID, etc.
  action TEXT NOT NULL, -- 'status_changed', 'cv_parsed', 'message_sent', 'document_uploaded', etc.
  entity_type TEXT NOT NULL, -- 'candidate', 'application', 'document', 'follow_up', 'interview'
  entity_id UUID NOT NULL,
  details JSONB DEFAULT '{}', -- before/after state, metadata
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- CONSENTS
-- ============================================

CREATE TABLE consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL, -- 'data_processing', 'marketing', 'ai_processing', 'data_sharing'
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMPTZ DEFAULT now(),
  withdrawn_at TIMESTAMPTZ,
  ip_address TEXT,
  source TEXT -- 'application_form', 'whatsapp', 'email'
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
-- ROW LEVEL SECURITY (basic — agency isolation)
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

-- For now, service_role key bypasses RLS (used by n8n backend).
-- Add per-user policies when building the auth layer.
```

---

## STEP 2: NEXT.JS WEB APPLICATION

### Project Structure

```
recruitment-app/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout with sidebar
│   │   ├── page.tsx                      # Dashboard home
│   │   ├── login/page.tsx                # Auth page
│   │   ├── candidates/
│   │   │   ├── page.tsx                  # Candidates list/inbox
│   │   │   └── [id]/page.tsx             # Candidate detail
│   │   ├── jobs/
│   │   │   ├── page.tsx                  # Jobs list
│   │   │   └── [id]/page.tsx             # Job detail + applications pipeline
│   │   ├── clients/
│   │   │   ├── page.tsx                  # Clients list
│   │   │   └── [id]/page.tsx             # Client detail
│   │   ├── pipeline/page.tsx             # Kanban pipeline view
│   │   ├── messages/page.tsx             # Follow-ups inbox
│   │   ├── interviews/page.tsx           # Interview calendar view
│   │   ├── reports/page.tsx              # Shortlist report builder
│   │   ├── documents/page.tsx            # Document tracker dashboard
│   │   ├── templates/page.tsx            # Message template manager
│   │   ├── settings/page.tsx             # Agency settings
│   │   └── audit/page.tsx                # Audit log viewer
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx               # Main nav sidebar
│   │   │   ├── Header.tsx                # Top bar with search + user menu
│   │   │   └── MobileNav.tsx
│   │   ├── candidates/
│   │   │   ├── CandidateCard.tsx          # Card in list view
│   │   │   ├── CandidateDetail.tsx        # Full detail panel
│   │   │   ├── CandidateSummary.tsx       # AI summary display
│   │   │   ├── CandidateTimeline.tsx      # Activity timeline
│   │   │   ├── ParseStatusBadge.tsx
│   │   │   └── CandidateFilters.tsx       # Search + filter bar
│   │   ├── jobs/
│   │   │   ├── JobCard.tsx
│   │   │   ├── JobDetail.tsx
│   │   │   └── JobMatchResults.tsx        # AI match explanations
│   │   ├── pipeline/
│   │   │   ├── KanbanBoard.tsx            # Drag-and-drop pipeline
│   │   │   ├── KanbanColumn.tsx
│   │   │   └── KanbanCard.tsx
│   │   ├── messages/
│   │   │   ├── MessageComposer.tsx        # Template picker + AI personalize
│   │   │   ├── MessageThread.tsx          # Conversation view
│   │   │   └── TemplateEditor.tsx
│   │   ├── documents/
│   │   │   ├── DocumentChecklist.tsx       # Required vs uploaded vs missing
│   │   │   ├── DocumentUploader.tsx
│   │   │   └── ExpiryWarnings.tsx
│   │   ├── interviews/
│   │   │   ├── InterviewScheduler.tsx
│   │   │   ├── InterviewCard.tsx
│   │   │   └── InterviewCalendar.tsx
│   │   ├── reports/
│   │   │   ├── ShortlistBuilder.tsx        # Select candidates for report
│   │   │   ├── ReportPreview.tsx
│   │   │   └── ReportGenerator.tsx
│   │   ├── dashboard/
│   │   │   ├── StatsCards.tsx              # Key metrics
│   │   │   ├── RecentActivity.tsx
│   │   │   ├── PendingActions.tsx          # Things needing attention
│   │   │   └── RecruiterWorkload.tsx
│   │   └── ui/                            # shadcn/ui components
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                  # Browser Supabase client
│   │   │   ├── server.ts                  # Server Supabase client
│   │   │   └── middleware.ts              # Auth middleware
│   │   ├── openai/
│   │   │   ├── client.ts                  # OpenAI client setup
│   │   │   ├── parse-cv.ts               # CV parsing function
│   │   │   ├── generate-summary.ts       # Candidate summary
│   │   │   ├── match-explanation.ts       # Job match analysis
│   │   │   ├── draft-message.ts           # Follow-up personalization
│   │   │   └── generate-report.ts         # Client report generation
│   │   ├── n8n/
│   │   │   └── webhooks.ts               # Webhook trigger helpers
│   │   ├── utils/
│   │   │   ├── constants.ts
│   │   │   ├── formatters.ts
│   │   │   └── validators.ts
│   │   └── types/
│   │       └── database.ts                # TypeScript types from Supabase
│   ├── hooks/
│   │   ├── use-candidates.ts
│   │   ├── use-jobs.ts
│   │   ├── use-applications.ts
│   │   ├── use-realtime.ts               # Supabase realtime subscriptions
│   │   └── use-audit.ts
│   └── api/                              # Next.js API routes (for n8n webhooks)
│       ├── webhooks/
│       │   ├── tally/route.ts            # Tally form submission
│       │   ├── whatsapp/route.ts         # WhatsApp inbound
│       │   └── calendly/route.ts         # Calendly booking
│       ├── ai/
│       │   ├── parse-cv/route.ts
│       │   ├── summary/route.ts
│       │   ├── match/route.ts
│       │   ├── draft-message/route.ts
│       │   └── generate-report/route.ts
│       └── reports/
│           └── shortlist/route.ts        # PDF generation
```

### Tech Stack & Dependencies

```json
{
  "dependencies": {
    "next": "14.x",
    "react": "18.x",
    "typescript": "5.x",
    "@supabase/supabase-js": "latest",
    "@supabase/ssr": "latest",
    "openai": "latest",
    "tailwindcss": "3.x",
    "@radix-ui/react-*": "latest",
    "class-variance-authority": "latest",
    "clsx": "latest",
    "tailwind-merge": "latest",
    "lucide-react": "latest",
    "@dnd-kit/core": "latest",
    "@dnd-kit/sortable": "latest",
    "date-fns": "latest",
    "react-hook-form": "latest",
    "zod": "latest",
    "@hookform/resolvers": "latest",
    "recharts": "latest",
    "jspdf": "latest",
    "html2canvas": "latest",
    "sonner": "latest",
    "zustand": "latest"
  }
}
```

### Key Pages to Build

#### 1. Dashboard (Home Page)
Show:
- Total candidates (this month), total open jobs, total active applications, placements this month
- Cards: "Candidates needing review" (parse_status = parsed, current_status = new)
- Cards: "Follow-ups awaiting reply" (status = sent, older than 48h)
- Cards: "Interviews this week"
- Cards: "Documents expiring in 30 days"
- Recent activity feed from audit_log (last 20 entries)

#### 2. Candidates List Page
- Search bar (searches full_name, email, phone, primary_role, skills)
- Filters: parse_status, current_status, source, primary_role, assigned_recruiter
- Sort: newest first, name, experience
- List view showing: name, role, experience, location, parse status badge, current status badge, assigned recruiter avatar, date applied
- Click opens candidate detail page

#### 3. Candidate Detail Page
Split into tabs:
- **Profile tab**: All parsed fields displayed cleanly. AI summary at top in a highlighted card. Edit button for recruiter to correct any field.
- **Applications tab**: Jobs this candidate is linked to, with status for each, match explanations
- **Documents tab**: DocumentChecklist component — shows required docs from active jobs, uploaded docs, missing docs, expiry warnings
- **Messages tab**: MessageThread showing all follow-ups (WhatsApp + email), with MessageComposer at bottom
- **Interviews tab**: Past and upcoming interviews for this candidate
- **Timeline tab**: Full audit trail — every action taken on this candidate

Action buttons across the top:
- "Generate AI Summary" → calls /api/ai/summary
- "Find Matching Jobs" → calls /api/ai/match → shows results in a modal with explanations, recruiter clicks to confirm each match
- "Send Follow-up" → opens MessageComposer modal
- "Request Documents" → generates document request with upload link
- "Schedule Interview" → opens InterviewScheduler modal
- Status dropdown (recruiter manually changes status → writes to audit_log)

#### 4. Pipeline Page (Kanban)
- Dropdown to select a Job (or "All Jobs")
- Columns = application_status values
- Cards show candidate name, role, days in current stage
- Drag-and-drop moves candidate between stages
- Every move: update application.status + application.status_changed_by = current recruiter + write to audit_log
- Right-click or kebab menu: "View candidate", "Send follow-up", "Schedule interview"

#### 5. Jobs Page
- List of all jobs with: title, client name, status badge, vacancies, applications count, priority badge, deadline
- Click opens job detail showing full description + linked applications as a mini-pipeline
- "Create Job" form with all job fields
- "Generate Matching Candidates" button → calls /api/ai/match for this job against all candidates → shows results for recruiter to review

#### 6. Reports Page (Shortlist Builder)
- Select a Job from dropdown
- Shows all candidates with status "shortlisted" or above for that job
- Checkboxes to select which candidates to include
- "Generate Report" button → calls /api/ai/generate-report → shows preview
- Recruiter edits the preview text
- "Download PDF" button → generates PDF with agency branding
- "Send to Client" → emails PDF to client contact

#### 7. Documents Dashboard
- Grid view: all candidates with active applications
- For each: green/yellow/red indicator for document completeness
- Filter: "missing documents", "expiring in 30 days", "expired"
- Bulk action: "Send document request to all with missing docs"

#### 8. Messages Page
- Inbox-style view of all follow-ups
- Tabs: "Awaiting Reply", "Recent", "All"
- Click opens the candidate's message thread
- Shows channel icon (WhatsApp/Email) per message

---

## STEP 3: OPENAI INTEGRATION — ALL PROMPTS

Create these as separate functions in `src/lib/openai/`:

### CV Parsing (`parse-cv.ts`)

```typescript
const CV_PARSE_SYSTEM_PROMPT = `You are a CV parser for a recruitment agency. Extract structured information
from the CV text below. Return ONLY valid JSON matching this schema:

{
  "full_name": string,
  "first_name": string | null,
  "last_name": string | null,
  "email": string | null,
  "phone": string | null,
  "whatsapp_number": string | null,
  "current_location": {"city": string | null, "country": string | null},
  "nationality": string | null,
  "date_of_birth": string | null,
  "gender": string | null,
  "years_experience": number | null,
  "primary_role": string | null,
  "skills": [string],
  "languages": [{"language": string, "proficiency": string}],
  "education": [{"degree": string, "institution": string, "year": string | null}],
  "work_history": [{"title": string, "company": string, "start": string, "end": string, "summary": string}],
  "certifications": [{"name": string, "issuer": string, "year": string | null, "expiry": string | null}],
  "work_authorization": string | null,
  "expected_salary": string | null,
  "notice_period": string | null,
  "willing_to_relocate": boolean | null,
  "parse_confidence": "high" | "medium" | "low",
  "parse_warnings": [string]
}

Rules:
- If a field is unclear or missing, return null. Never guess or infer.
- Do not infer demographic information not stated in the CV.
- Do not score, rank, or evaluate the candidate quality.
- For years_experience, calculate from work history dates if possible.
- Normalize phone numbers to include country code if visible.
- Set parse_confidence to "low" and explain in parse_warnings if the CV is
  poorly formatted, in an unusual language, image-only, or contains contradictions.
- Handle CVs in any language. Extract fields in English where possible,
  keep original names/institutions as-is.`;

// Use model: "gpt-4o"
// Temperature: 0.1 (low for extraction accuracy)
// Response format: { type: "json_object" }
```

### Candidate Summary (`generate-summary.ts`)

```typescript
const SUMMARY_SYSTEM_PROMPT = `You are summarizing a candidate profile for a recruiter who will spend
30 seconds reading this before deciding whether to look closer.

Write 3-5 sentences in plain professional English.

Cover: current role and total experience, most recent relevant employer
and tenure, 2-3 standout skills or certifications, location and work
authorization status, languages spoken, and anything notable (salary
expectation, notice period, relocation willingness) if available.

Do NOT:
- Recommend whether to hire or reject
- Assign any score, grade, or ranking
- Use phrases like "strong candidate", "good fit", "ideal for"
- Make assumptions beyond what is in the profile data
- Reference protected characteristics (age, marital status, religion,
  ethnicity, disability) even if present in the data
- Use bullet points — write flowing prose`;

// Use model: "gpt-4o-mini" (cheaper, summary is straightforward)
// Temperature: 0.3
```

### Job Match Explanation (`match-explanation.ts`)

```typescript
const MATCH_SYSTEM_PROMPT = `You are helping a recruiter understand how a candidate's profile relates
to a job requirement. You are NOT deciding fit. You are providing a factual
comparison the recruiter will use to make their own decision.

Return JSON:
{
  "alignment_points": [string],
  "gaps_or_unknowns": [string],
  "clarifying_questions": [string],
  "notes": string
}

Rules:
- Do not output a score, percentage, rank, or pass/fail.
- Do not say "good fit", "strong candidate", "weak candidate",
  "recommend", "not recommend", or similar evaluative language.
- State facts only: "Candidate has 4 years as RN; job requires minimum 3."
- If something is missing from the candidate profile, list it as a gap
  or unknown — never assume the candidate has or lacks a skill.
- Keep alignment_points and gaps_or_unknowns to 3-5 items each.
- Keep clarifying_questions to 2-3 practical questions the recruiter
  could ask the candidate to resolve unknowns.`;

// Use model: "gpt-4o"
// Temperature: 0.2
// Response format: { type: "json_object" }
```

### Draft Follow-up Message (`draft-message.ts`)

```typescript
const DRAFT_MESSAGE_PROMPT = `You are drafting a short, friendly {{channel}} message from a recruiter
at {{agency_name}} to a candidate.

Purpose: {{purpose}}

Constraints:
- Maximum {{max_chars}} characters
- Warm, professional tone
- Use the candidate's first name once at the start
- Include a single clear call-to-action
- For WhatsApp: keep it conversational, 2-3 short paragraphs max
- For email: include a subject line as the first line prefixed with "Subject: "
- Do not make promises about job outcomes, salary, or timelines
  unless explicitly stated in the brief
- Do not request sensitive personal data via message — direct to
  secure upload link if documents are needed
- Do not use emojis excessively (max 1-2 if WhatsApp)

Candidate first name: {{first_name}}
Recruiter name: {{recruiter_name}}
Context: {{context}}`;

// Use model: "gpt-4o-mini"
// Temperature: 0.5 (slightly creative for messages)
```

### Client Shortlist Report (`generate-report.ts`)

```typescript
const REPORT_SYSTEM_PROMPT = `You are drafting a client-facing shortlist report for {{client_company}}
regarding their open role: {{job_title}} in {{job_location}}.

For each candidate provided, write:
1. A 3-4 sentence professional profile summary
2. A "Relevant Qualifications" section (2-4 bullet points mapped to
   job requirements)
3. Languages and key certifications (one line)
4. Availability and salary expectations if provided (one line)

Style:
- Professional, neutral, factual
- Do NOT rank candidates or recommend one over another
- Do NOT compare candidates to each other
- Present candidates in the exact order provided
- Omit protected characteristics (age, gender, religion, marital status,
  photo references) unless legally required for this jurisdiction
- Use the candidate's full name as the section header

Output as clean text with clear section breaks between candidates.
The recruiter will review and edit before sending.`;

// Use model: "gpt-4o"
// Temperature: 0.3
```

---

## STEP 4: API ROUTES

### `/api/ai/parse-cv/route.ts`
- Accepts: { candidate_id, cv_text } or { candidate_id, cv_file_url }
- If file URL: fetch file, extract text (use pdf-parse for PDF)
- Send to OpenAI with CV_PARSE_SYSTEM_PROMPT
- Parse JSON response
- Update candidate record with all parsed fields
- Set parse_status = 'parsed' (or 'needs_review' if low confidence)
- Write to audit_log: { actor_type: 'ai', action: 'cv_parsed', entity_type: 'candidate' }
- Return parsed data

### `/api/ai/summary/route.ts`
- Accepts: { candidate_id }
- Fetch candidate from DB
- Send to OpenAI with SUMMARY_SYSTEM_PROMPT
- Update candidate.ai_summary
- Write to audit_log
- Return summary text

### `/api/ai/match/route.ts`
- Accepts: { candidate_id, job_ids[] } OR { job_id, candidate_ids[] }
- For each pair, send to OpenAI with MATCH_SYSTEM_PROMPT
- Return array of match explanations
- Do NOT auto-create applications — return results to frontend
- Frontend shows results, recruiter clicks "Confirm Match" to create application
- When application created from AI suggestion: is_ai_suggested = true, recruiter_confirmed = true

### `/api/ai/draft-message/route.ts`
- Accepts: { candidate_id, channel, purpose, template_id? }
- Fetch candidate + template
- Send to OpenAI with DRAFT_MESSAGE_PROMPT
- Return drafted message for recruiter preview (NOT auto-sent)
- Recruiter reviews, edits, clicks "Send"
- On send: write to follow_ups table, trigger n8n webhook for actual delivery

### `/api/ai/generate-report/route.ts`
- Accepts: { job_id, candidate_ids[], client_id }
- Fetch all candidate summaries + job details + client info
- Send to OpenAI with REPORT_SYSTEM_PROMPT
- Return formatted report text
- Recruiter reviews and edits
- "Download PDF" generates PDF client-side with jsPDF

### `/api/webhooks/tally/route.ts`
- Receives Tally form submission webhook
- Extracts: name, email, phone, whatsapp, location, role, cv_file
- Uploads CV to Supabase Storage
- Creates candidate record with parse_status = 'pending'
- Triggers CV parsing via /api/ai/parse-cv
- Sends acknowledgment (trigger n8n webhook for WhatsApp/email)
- Writes to audit_log

---

## STEP 5: N8N WORKFLOW REFERENCE

These n8n workflow templates already exist and can be imported/adapted:

### Existing Templates to Import:
1. **CV Parsing + Applicant Tracking**
   - https://n8n.io/workflows/8751 — GPT-4 CV parsing with form intake and Gmail alerts
   - https://n8n.io/workflows/6216 — CV screening with email parsing
   - https://n8n.io/workflows/2572 — CV screening with OpenAI + Supabase

2. **WhatsApp Business Integration**
   - https://n8n.io/workflows/3586 — WhatsApp chatbot for text, voice, images, PDFs
   - n8n has a native WhatsApp Business Cloud node (trigger + send)
   - https://n8n.io/workflows/5194 — Multi-channel support (WhatsApp + email)

3. **Interview Scheduling**
   - https://n8n.io/workflows/11462 — Appointment system with Supabase + AI
   - https://n8n.io/workflows/3363 — Interview scheduling with Google Calendar + GPT-4o
   - https://n8n.io/workflows/5001 — Interview scheduling with Sheets + Calendar + Gmail
   - https://n8n.io/workflows/8528 — Candidate shortlisting with Calendly

4. **PDF/Report Generation**
   - https://n8n.io/workflows/12554 — PDF generation from HTML + Gmail + Supabase

5. **Full Recruitment Pipelines (study these for flow patterns)**
   - https://n8n.io/workflows/4813 — End-to-end: screening, assessments, interviews
   - https://n8n.io/workflows/6609 — Full recruitment: parsing, evaluation, outreach
   - https://n8n.io/workflows/4055 — CV parser + job fit evaluator + email notifier

### Custom Workflows to Build in n8n:

#### Flow 1: Application Intake
```
Trigger: Webhook from Tally/your Next.js app
→ Upload CV to Supabase Storage
→ Create candidate record in Supabase
→ Call your Next.js /api/ai/parse-cv endpoint
→ If parse_status = 'parsed': call /api/ai/summary
→ Send acknowledgment via WhatsApp (if whatsapp_number) or Email
→ Write audit_log entry
```

#### Flow 2: Document Request
```
Trigger: Webhook from Next.js (recruiter clicks "Request Documents")
→ Receive: candidate_id, required_documents[]
→ Generate Tally form URL with pre-filled candidate_id
→ Send WhatsApp message with upload link
→ Send email with upload link (backup)
→ Write follow_up record
→ Write audit_log
```

#### Flow 3: Follow-up Delivery
```
Trigger: Webhook from Next.js (recruiter approves a drafted message)
→ Receive: candidate_id, channel, message_body, follow_up_id
→ If channel = 'whatsapp': send via WhatsApp Business Cloud node
→ If channel = 'email': send via Gmail node
→ Update follow_up.status = 'sent'
→ Update follow_up.sent_at
→ Write audit_log
```

#### Flow 4: WhatsApp Inbound Handler
```
Trigger: WhatsApp Business Cloud trigger (incoming message)
→ Extract: sender phone, message text, media (if any)
→ Match sender to candidate by whatsapp_number in Supabase
→ If candidate found:
  → Create follow_up record (direction: 'inbound')
  → If message has attachment: upload to Supabase Storage, create document record
  → Update any 'sent' follow_ups to 'replied'
→ If candidate NOT found:
  → Create new candidate record with phone only, parse_status = 'pending'
  → Send "Thanks for your message, please apply at [form URL]"
→ Write audit_log
```

#### Flow 5: Interview Reminders
```
Trigger: Schedule (runs every hour)
→ Query interviews where:
  - status = 'scheduled'
  - scheduled_at is within next 24h AND reminder_sent_24h = false
  OR scheduled_at is within next 1h AND reminder_sent_1h = false
→ For each:
  → Send WhatsApp reminder (approved template)
  → Update reminder_sent flag
→ Write audit_log
```

#### Flow 6: Document Expiry Check
```
Trigger: Schedule (runs daily at 8am)
→ Query documents where expiry_date is within 30 days
→ Group by candidate
→ For each candidate with expiring docs:
  → Send notification to assigned recruiter (email or in-app)
→ For docs expired today: update verification_status = 'expired'
→ Write audit_log
```

#### Flow 7: Daily Recruiter Digest
```
Trigger: Schedule (runs at 8am, one per recruiter)
→ For each active recruiter:
  → Fetch: new candidates assigned (last 24h)
  → Fetch: follow-ups awaiting reply > 48h
  → Fetch: interviews today
  → Fetch: documents expiring in 7 days
  → Call OpenAI to generate a 3-sentence daily summary
  → Send via email
```

---

## STEP 6: SEED DATA FOR DEMO

Generate realistic fake data for the demo. Create a seed script (`scripts/seed.ts`):

- **1 Agency**: "ProStaff International" — overseas recruitment, healthcare + construction
- **3 Clients**:
  1. "Al Rashid Medical Group" — Saudi Arabia, healthcare
  2. "Gulf Construction Corp" — UAE, construction
  3. "TechBridge Solutions" — UK, IT staffing
- **4 Recruiters**: Sarah (admin), Ahmed, Maria, James
- **10 Jobs**: Mix across 3 clients — 4 healthcare (nurses, physiotherapists, lab techs), 3 construction (electricians, welders, site engineers), 3 IT (fullstack dev, DevOps, QA)
- **50 Candidates**: Realistic names from Philippines, India, Pakistan, Egypt, Nigeria. Vary experience (1-15 years), skills, certifications. Include:
  - 8-10 with missing documents
  - 5 with expired certifications
  - 3 with parse_status = 'needs_review' (messy CVs)
  - 5 with no email (WhatsApp only)
- **30 Applications**: Spread across jobs with various statuses
- **15 Follow-ups**: Mix of WhatsApp and email, various statuses
- **8 Interviews**: Past and upcoming
- **20 Documents**: Mix of types and verification statuses
- **Audit log entries** for all of the above

---

## STEP 7: DESIGN DIRECTION

### Visual Style
- **Theme**: Professional, clean, data-dense but not cluttered
- **Color palette**: Deep navy (#1a1f36) as primary, teal (#0d9488) as accent, warm gray backgrounds, status colors (green for positive, amber for warning, red for critical)
- **Font**: Use "Plus Jakarta Sans" from Google Fonts — modern, professional, readable at small sizes
- **Layout**: Sidebar navigation (collapsible), main content area with cards/tables
- **Dark mode**: Support both light and dark with CSS variables
- **Mobile**: Responsive — recruiters check on phones between interviews

### Key UI Patterns
- **Status badges**: Color-coded pills for application_status, parse_status, doc_verification
- **Action buttons**: Prominent, clearly labeled, grouped logically
- **AI indicators**: Small "AI" badge next to any content generated by AI (summaries, match explanations, drafted messages) — transparency for compliance
- **Loading states**: Skeleton loaders for data, progress indicator for AI operations
- **Empty states**: Helpful illustrations + CTAs when no data yet
- **Toast notifications**: For success/error feedback (use sonner)
- **Confirmation dialogs**: Before any destructive action or status change

---

## BUILD ORDER

1. Set up Next.js project with TypeScript, Tailwind, shadcn/ui
2. Set up Supabase project, run migration SQL
3. Build Supabase client utilities (browser + server)
4. Build authentication (Supabase Auth with email/password)
5. Build layout (sidebar + header + responsive shell)
6. Build dashboard home page with mock stats
7. Build candidates list page with search/filter
8. Build candidate detail page (profile tab first)
9. Build OpenAI integration — CV parsing
10. Build OpenAI integration — candidate summary
11. Build OpenAI integration — job match explanation
12. Build jobs pages (list + detail)
13. Build pipeline kanban page
14. Build message composer + follow-up drafting
15. Build document tracker
16. Build interview scheduler UI
17. Build report builder + PDF generation
18. Build API webhook routes for n8n integration
19. Build audit log viewer
20. Build settings page
21. Run seed data script
22. Test full end-to-end flow
23. Polish UI, fix edge cases
24. Set up n8n workflows connecting to the app

---

## IMPORTANT REMINDERS

1. **Every AI output must be reviewable and editable by a recruiter before it affects a candidate.**
2. **Every status change writes to audit_log with the recruiter who made it.**
3. **AI never creates applications, sends messages, or changes statuses autonomously.**
4. **The parse_status and ai_summary fields clearly indicate AI-generated content.**
5. **All AI actions are logged in audit_log with actor_type = 'ai'.**
6. **Use Supabase realtime subscriptions for live updates on the dashboard.**
7. **Handle errors gracefully — show user-friendly messages, never expose raw errors.**
8. **All dates/times should handle timezones properly (store as UTC, display in user's timezone).**
