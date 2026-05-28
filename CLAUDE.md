# CLAUDE.md — AI Recruitment Operations System

## What This Project Is

An **internal recruitment agency operations dashboard** for staffing agencies.
Built with Next.js 14, Supabase, OpenAI, and n8n automation workflows.

**THIS IS NOT A CANDIDATE-FACING APP.**
Candidates never log in. Candidates never see this dashboard.
Candidates never interact with this application directly.

This is a tool used exclusively by:
- Recruiters (daily users)
- Agency admins/owners (oversight)
- Optionally, clients (read-only reports — future feature)

Candidates enter the system through **external sources**, not through the app:
- WhatsApp (candidate sends CV via WhatsApp → n8n creates record)
- Email (candidate emails CV → n8n creates record)
- Job board applications (Indeed, Bayt, LinkedIn → n8n creates record)
- Referrals (recruiter manually adds)
- Walk-ins (recruiter manually adds)
- Recruiter manual upload (recruiter adds candidate + uploads CV in dashboard)
- Optional website form (Tally/Typeform — built later, not part of this app)

The system helps recruitment agencies:
- Add and manage candidates from multiple external intake sources
- Parse CVs using AI to extract structured candidate data
- Match candidates to jobs (with human review, never auto-decide)
- Send WhatsApp/email follow-ups to candidates via n8n
- Track candidate documents, certifications, and expiry dates
- Schedule and track interviews
- Generate client-ready shortlist reports as PDFs

**CRITICAL COMPLIANCE RULE — Read this first:**
The AI NEVER rejects, ranks, scores, or auto-decides on candidates.
AI only assists, summarizes, organizes, and prepares.
Every status change on a candidate MUST have a `recruiter_id` attached.
It must be physically impossible in the UI for AI to advance or reject
a candidate without a recruiter clicking to confirm.

---

## How Candidates Enter the System

```
EXTERNAL SOURCES (not part of this app):
┌─────────────────────────────────────────────────────┐
│  WhatsApp CV ──→ n8n workflow ──→ Supabase          │
│  Email CV ─────→ n8n workflow ──→ Supabase          │
│  Job Board ────→ n8n workflow ──→ Supabase          │
│  Website Form ─→ n8n workflow ──→ Supabase          │
│  Referral ─────→ Recruiter adds manually in dashboard│
│  Walk-in ──────→ Recruiter adds manually in dashboard│
└─────────────────────────────────────────────────────┘
                        │
                        ▼
THIS APP (internal recruiter dashboard):
┌─────────────────────────────────────────────────────┐
│  Recruiter logs in → sees new candidates            │
│  → reviews AI-parsed CV data                        │
│  → generates AI summary                             │
│  → matches to jobs                                  │
│  → sends follow-ups (via n8n to WhatsApp/email)     │
│  → tracks documents                                 │
│  → schedules interviews                             │
│  → builds shortlist reports for clients              │
└─────────────────────────────────────────────────────┘
```

The app must be structured so that n8n can create candidate records
automatically via Supabase API/webhooks. The API routes accept
candidate data from external sources (n8n posts to our webhook
endpoints). The dashboard then shows these candidates to recruiters.

---

## Tech Stack

| Layer | Tool | Notes |
|-------|------|-------|
| Framework | Next.js 14 App Router | TypeScript only |
| Database | Supabase (Postgres) | + Auth + Storage + Realtime |
| AI | OpenAI | GPT-4o for parsing/reports, GPT-4o-mini for messages |
| Automation | n8n (self-hosted) | Connected via webhooks, handles external intake |
| Styling | Tailwind CSS + shadcn/ui | Custom design tokens below |
| State | Zustand | For global UI state only |
| Forms | React Hook Form + Zod | All forms validated |
| Charts | Recharts | For dashboard metrics |
| PDF | jsPDF + html2canvas | Client-side PDF generation |
| Drag/Drop | @dnd-kit | For kanban pipeline |
| Toasts | Sonner | For all notifications |
| Dates | date-fns | All date formatting |

---

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Redirects to /dashboard
│   ├── login/              # Recruiter/admin login ONLY
│   ├── (dashboard)/        # Protected dashboard route group
│   │   ├── layout.tsx      # Dashboard layout with sidebar
│   │   ├── dashboard/      # Home — stats + pending actions
│   │   ├── candidates/
│   │   │   ├── page.tsx    # List with search/filter
│   │   │   └── [id]/page.tsx  # Candidate detail (tabbed)
│   │   ├── jobs/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── clients/
│   │   ├── pipeline/       # Kanban board
│   │   ├── messages/       # Follow-ups inbox
│   │   ├── interviews/
│   │   ├── reports/        # Shortlist report builder
│   │   ├── documents/      # Document tracker
│   │   ├── templates/      # Message templates
│   │   ├── settings/
│   │   └── audit/          # Audit log viewer
├── components/
│   ├── layout/             # Sidebar, Header, MobileNav
│   ├── candidates/         # All candidate-related components
│   ├── jobs/
│   ├── pipeline/           # Kanban components
│   ├── messages/
│   ├── documents/
│   ├── interviews/
│   ├── reports/
│   ├── dashboard/
│   └── ui/                 # shadcn/ui components (do not edit these)
├── lib/
│   ├── supabase/
│   │   ├── client.ts       # Browser client (for Client Components)
│   │   ├── server.ts       # Server client (for Server Components + API routes)
│   │   └── middleware.ts
│   ├── openai/
│   │   ├── client.ts
│   │   ├── parse-cv.ts
│   │   ├── generate-summary.ts
│   │   ├── match-explanation.ts
│   │   ├── draft-message.ts
│   │   └── generate-report.ts
│   ├── n8n/
│   │   └── webhooks.ts     # Helper to call n8n webhook URLs
│   ├── utils/
│   │   ├── constants.ts
│   │   ├── formatters.ts
│   │   └── validators.ts
│   └── types/
│       └── database.ts     # TypeScript types matching Supabase schema
├── hooks/
│   ├── use-candidates.ts
│   ├── use-jobs.ts
│   ├── use-applications.ts
│   ├── use-realtime.ts     # Supabase realtime subscriptions
│   └── use-audit.ts
└── app/api/                # API routes (Next.js Route Handlers)
    ├── webhooks/            # n8n posts candidate data here
    │   ├── intake/route.ts  # New candidate from external source
    │   ├── whatsapp/route.ts # WhatsApp inbound messages
    │   └── calendly/route.ts
    ├── ai/
    │   ├── parse-cv/route.ts
    │   ├── summary/route.ts
    │   ├── match/route.ts
    │   ├── draft-message/route.ts
    │   └── generate-report/route.ts
    └── reports/
        └── shortlist/route.ts
```

---

## Environment Variables

Always use these exact variable names. Never hardcode values.

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # Server only, never expose to client

# OpenAI
OPENAI_API_KEY=                   # Server only

# n8n Webhooks (server only)
N8N_WEBHOOK_URL=                  # Base URL of n8n instance
N8N_INTAKE_WEBHOOK=               # /webhook/intake
N8N_FOLLOWUP_WEBHOOK=             # /webhook/followup
N8N_DOCUMENT_REQUEST_WEBHOOK=     # /webhook/document-request
N8N_REPORT_DELIVERY_WEBHOOK=      # /webhook/report-delivery

# App
NEXT_PUBLIC_APP_URL=              # For generating form/upload links
```

---

## Database Tables (Supabase)

These tables already exist. Never recreate them. Use the schema as-is.

| Table | Purpose |
|-------|---------|
| `agencies` | The recruitment agency (tenant) |
| `recruiters` | Agency team members who log into this dashboard |
| `clients` | Companies that hire through the agency |
| `jobs` | Open positions clients want filled |
| `candidates` | People whose CVs the agency has received (they never access this app) |
| `applications` | A candidate linked to a job (join table with pipeline status) |
| `documents` | Files the agency has collected from candidates |
| `follow_ups` | Outbound/inbound messages to candidates (WhatsApp + email, sent via n8n) |
| `interviews` | Scheduled/completed interviews |
| `message_templates` | Approved templates for WhatsApp/email follow-ups |
| `audit_log` | Every action ever taken — compliance critical (NEVER delete from this) |
| `consents` | GDPR/data processing consent records |

**Key rules:**
- `applications.status_changed_by` must always be a recruiter UUID
- `audit_log` is append-only — never update or delete rows
- `documents` — always write `uploaded_at`, never overwrite files
- `follow_ups` — AI-drafted messages have `ai_drafted = true` and
  `recruiter_approved = false` until recruiter confirms
- `candidates.source` tracks HOW the candidate entered:
  'whatsapp', 'email', 'job_board', 'referral', 'walk_in', 'manual_upload', 'website_form'
- Candidate records can be created by:
  1. Recruiter manually via "Add Candidate" in dashboard
  2. n8n workflow posting to /api/webhooks/intake (from WhatsApp, email, job boards)

---

## Candidate Intake — How "Add Candidate" Works in the Dashboard

When a recruiter clicks "Add Candidate" in the dashboard:
1. Modal/form opens with fields: name, email, phone, WhatsApp, nationality,
   country, city, primary role, experience years, source (dropdown), CV file upload
2. On submit:
   - Upload CV file to Supabase Storage: `candidates/{uuid}/cv_{timestamp}.pdf`
   - Create candidate record in Supabase with `parse_status = 'pending'`
   - Set `source = 'manual_upload'` (or whatever recruiter selects)
   - Write to audit_log: actor_type='recruiter', action='candidate_created'
   - Automatically trigger CV parsing (call /api/ai/parse-cv)
   - Show success toast, redirect to candidate detail page
3. CV parsing runs in background:
   - Extracts text from PDF
   - Sends to OpenAI → gets structured JSON back
   - Updates candidate record with parsed fields
   - Sets parse_status = 'parsed' (or 'needs_review' if low confidence)
   - Generates AI summary
   - Writes to audit_log: actor_type='ai', action='cv_parsed'

When n8n creates a candidate (from WhatsApp/email/job board):
1. n8n posts to /api/webhooks/intake with candidate data + CV file
2. Same flow as above but source = 'whatsapp' or 'email' or 'job_board'
3. The new candidate appears in the recruiter's dashboard automatically
4. No recruiter action needed for creation — but all decisions still require recruiter

---

## OpenAI Usage Rules

**Models:**
- `gpt-4o` — CV parsing, job match explanations, client reports
- `gpt-4o-mini` — Candidate summaries, follow-up message drafts, daily digests

**Temperature:**
- 0.1 — CV parsing (accuracy matters)
- 0.2 — Match explanations (factual)
- 0.3 — Summaries and reports (some natural language variation ok)
- 0.5 — Message drafts (conversational)

**Response format:**
- Always use `response_format: { type: "json_object" }` for structured data
- Always wrap calls in try/catch
- On failure: log to audit_log, surface error to recruiter, never silently fail
- Always write to audit_log after every AI call:
  `{ actor_type: 'ai', actor_id: 'openai', action: 'cv_parsed' | 'summary_generated' | etc }`

**What AI must NEVER do:**
- Return a numeric score for a candidate
- Use phrases like "strong candidate", "good fit", "recommend", "not suitable"
- Auto-create application records
- Auto-send messages to candidates or clients
- Auto-change application status
- Make hiring decisions or recommendations

---

## Supabase Usage Rules

**Client selection:**
- Browser/Client Components → `createBrowserClient()` from `@supabase/ssr`
- Server Components → `createServerClient()` from `@supabase/ssr`
- API Routes receiving n8n webhooks → use `SUPABASE_SERVICE_ROLE_KEY` (bypasses RLS)
- Never use service_role key in Client Components or expose it to browser

**Realtime:**
- Use Supabase realtime on the dashboard for live candidate updates
- Subscribe to `candidates` and `follow_ups` tables
- When n8n creates a new candidate, it appears in dashboard without refresh
- Unsubscribe on component unmount

**Storage:**
- CVs: `candidates/{candidate_id}/cv_{timestamp}.pdf`
- Documents: `candidates/{candidate_id}/docs/{document_type}_{timestamp}.{ext}`
- Reports: `reports/{job_id}/shortlist_{timestamp}.pdf`

---

## Design System

**Color Palette (CSS variables in globals.css):**
```css
--color-primary: #1a1f36;       /* Deep navy — sidebar, headers */
--color-accent: #0d9488;        /* Teal — CTAs, active states */
--color-bg: #f8f9fc;            /* Light gray — page background */
--color-surface: #ffffff;       /* White — cards */
--color-border: #e2e8f0;        /* Light border */
--color-text-primary: #1a1f36;  /* Main text */
--color-text-muted: #64748b;    /* Secondary text */
--color-success: #10b981;       /* Green — placed, verified */
--color-warning: #f59e0b;       /* Amber — pending, expiring */
--color-danger: #ef4444;        /* Red — rejected, expired, failed */
--color-info: #3b82f6;          /* Blue — scheduled, info */
```

**Font:** Plus Jakarta Sans (load from Google Fonts)
- Headings: 600-700 weight
- Body: 400-500 weight
- Monospace (for IDs, codes): JetBrains Mono

**Status Badge Colors:**
```
applied             → gray
screening           → blue
shortlisted         → teal/accent
interview_scheduled → purple
interviewed         → indigo
submitted_to_client → orange
client_approved     → lime
offered             → green
placed              → emerald (bold)
rejected_*          → red (muted, not alarming)
withdrew            → gray (muted)
```

**Source Badge Colors:**
```
whatsapp        → green
email           → blue
job_board       → purple
referral        → amber
walk_in         → gray
manual_upload   → teal
website_form    → indigo
```

**AI Content Indicators:**
Any content generated by AI must show a small badge:
```tsx
<span className="ai-badge">
  <SparklesIcon size={10} /> AI
</span>
```
Style: teal/accent background, white text, 10px font, pill shape.
This applies to: ai_summary field, match explanations, drafted messages,
generated reports — anything where AI produced it.

---

## Component Patterns

**Loading states:** Always use skeleton loaders, never spinners for data.

**Empty states:** Every list/table needs an empty state component with:
- A relevant icon
- A short message ("No candidates yet")
- A CTA button ("Add Candidate" or "Upload CV")

**Confirmation dialogs:** Use shadcn AlertDialog before:
- Changing application status
- Deleting anything
- Sending messages to candidates
- Submitting shortlist to client

**Error handling:** Never show raw error messages to users.
Show: "Something went wrong. Please try again." with a retry button.
Log full error to console in development.

**Audit trail on every status change:**
```typescript
const updateApplicationStatus = async (
  applicationId: string,
  newStatus: ApplicationStatus,
  recruiterId: string,
  previousStatus: string
) => {
  // 1. Update the application
  await supabase
    .from('applications')
    .update({
      status: newStatus,
      status_changed_by: recruiterId,
      status_changed_at: new Date().toISOString()
    })
    .eq('id', applicationId);

  // 2. ALWAYS write to audit_log
  await supabase
    .from('audit_log')
    .insert({
      actor_type: 'recruiter',
      actor_id: recruiterId,
      action: 'status_changed',
      entity_type: 'application',
      entity_id: applicationId,
      details: { from: previousStatus, to: newStatus }
    });
};
```

---

## API Route Patterns

**Recruiter-triggered routes** (from dashboard buttons):
```typescript
// Always check auth — only logged-in recruiters can use these
const supabase = createClient()
const { data: { user } } = await supabase.auth.getUser()
if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
```

**n8n webhook routes** (external intake, no auth — use service key):
```typescript
// /api/webhooks/intake — n8n posts new candidates here
// Use service_role key — n8n is a trusted backend service
// Validate with a shared secret header instead of user auth:
const webhookSecret = req.headers.get('x-webhook-secret')
if (webhookSecret !== process.env.N8N_WEBHOOK_SECRET) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
// Then use service_role supabase client to insert candidate
```

---

## What NOT to Build

Do not build these — they are out of scope:

- ❌ Candidate login or signup page
- ❌ Candidate-facing dashboard or portal
- ❌ Public candidate application form (handled by external Tally/Typeform + n8n, not this app)
- ❌ Candidate self-service (document upload portal, status check page)
- ❌ Multi-tenant agency switching (single agency per deployment)
- ❌ AI auto-scoring or auto-ranking candidates
- ❌ Real-time chat between recruiter and candidate inside the app
- ❌ Job board posting / external public job listings page
- ❌ Payroll or invoicing features
- ❌ Video interview recording
- ❌ Mobile native app (responsive web only)
- ❌ Client login portal (future feature)

**The ONLY people who log into this app are recruiters and agency admins.**
Everyone else (candidates, clients) interacts through external channels
(WhatsApp, email, forms, PDF reports) that n8n handles.

---

## Build Priority Order

When starting a new session, always check what exists first.
Build in this order — do not skip ahead:

1. ~~Supabase schema migration (SQL)~~ ✅ DONE
2. ~~TypeScript database types~~ ✅ DONE
3. ~~Supabase client utilities~~ ✅ DONE
4. ~~Auth middleware + login page~~ ✅ DONE
5. ~~Root layout + sidebar + header~~ ✅ DONE
6. ~~Dashboard home page~~ ✅ DONE
7. **Candidates list page** ← NEXT
8. Candidate detail page (tabbed)
9. Add Candidate form (recruiter manually adds + uploads CV)
10. OpenAI CV parsing integration
11. OpenAI candidate summary generation
12. Jobs list + detail pages
13. Clients list + detail pages
14. OpenAI job match explanation
15. Pipeline kanban
16. Message composer + follow-up drafting (recruiter sends via n8n)
17. Document tracker
18. Interview scheduler
19. Report builder + PDF generation
20. Webhook API routes (for n8n to post candidates into the system)
21. Audit log viewer
22. Settings page
23. Seed data script (demo data)

---

## Coding Standards

- TypeScript strict mode — no `any` types
- All async functions wrapped in try/catch
- All Supabase queries check for errors: `const { data, error } = await ...`
- No inline styles — use Tailwind classes or CSS variables
- No hardcoded colors — use CSS variables
- All dates stored as ISO 8601 UTC strings, displayed in user's locale
- All money values stored as NUMERIC(12,2) in DB
- File size limits: CV 10MB max, documents 20MB max
- All forms use React Hook Form + Zod schema validation
- Components in PascalCase, files in PascalCase for components, kebab-case for utils
- Use Server Components by default, Client Components only when needed (interactivity, hooks)

---

## When You're Unsure

1. Check the database types in `src/lib/types/database.ts` first
2. Check what the Supabase table structure is before writing a query
3. If building a new component, check if a similar one exists in `components/`
4. If adding a new AI call, follow the exact pattern in `lib/openai/parse-cv.ts`
5. If modifying application status, ALWAYS include the audit_log write
6. Remember: candidates NEVER access this app. This is a recruiter tool.
7. All candidate communication (WhatsApp, email) goes through n8n, not directly from this app.
