# ProStaff — AI Recruitment Operations Dashboard

Internal staffing agency dashboard for managing candidates, jobs, clients, pipeline, and compliance — powered by Next.js 14, Supabase, and OpenAI.

**Not a candidate-facing app.** Candidates never log in. Recruiters and agency admins use this to manage their entire recruitment operation.

---

## Tech Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 14 App Router (TypeScript) |
| Database | Supabase (Postgres + Auth + Storage + Realtime) |
| AI | OpenAI GPT-4o / GPT-4o-mini |
| Automation | n8n (self-hosted, handles WhatsApp/email intake) |
| Styling | Tailwind CSS + shadcn/ui (base-ui primitives) |
| Forms | React Hook Form + Zod |
| PDF | jsPDF (client-side, programmatic) |
| Drag/Drop | @dnd-kit (pipeline kanban) |
| Toasts | Sonner |

---

## Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)
- An [OpenAI](https://platform.openai.com) API key
- (Optional) A self-hosted [n8n](https://n8n.io) instance for automation

---

## Setup

### 1. Clone and install

```bash
git clone https://github.com/awabsaad226-hub/Recruitment-App.git
cd Recruitment-App/recruitment-app
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in your values:

```env
NEXT_PUBLIC_SUPABASE_URL=         # Supabase → Settings → API → Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=    # Supabase → Settings → API → anon public key
SUPABASE_SERVICE_ROLE_KEY=        # Supabase → Settings → API → service_role key
OPENAI_API_KEY=                   # OpenAI → API Keys
N8N_WEBHOOK_URL=                  # Your n8n base URL (optional)
N8N_WEBHOOK_SECRET=               # Shared secret for webhook validation (optional)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Run the database migration

1. Open your Supabase project → **SQL Editor**
2. Paste and run the schema migration SQL (found in `supabase/migrations/`)
3. This creates all tables: `agencies`, `recruiters`, `candidates`, `applications`, `jobs`, `clients`, `documents`, `follow_ups`, `interviews`, `message_templates`, `audit_log`, `consents`

### 4. Create the first admin user

1. Go to **Supabase → Authentication → Users** → Add User
2. Enter email (e.g. `admin@youragency.com`) and a password
3. Note the UUID — you'll need it for the recruiter record

### 5. Create agency and recruiter records

Run in the Supabase SQL Editor:

```sql
-- Create agency
INSERT INTO agencies (id, name, slug, email, country, city)
VALUES (gen_random_uuid(), 'Your Agency Name', 'your-agency', 'admin@youragency.com', 'UAE', 'Dubai')
RETURNING id;

-- Use the returned agency ID:
INSERT INTO recruiters (agency_id, auth_user_id, full_name, email, role, is_active)
VALUES (
  '<agency_id>',
  '<auth_user_uuid>',
  'Your Name',
  'admin@youragency.com',
  'admin',
  true
);
```

### 6. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in.

### 7. (Optional) Load demo data

```bash
npm run seed
```

Creates: 1 agency, 4 recruiters, 3 clients, 10 jobs, 50 candidates, 30 applications, 25 documents, 20 follow-ups, 10 interviews, 5 templates, and 185+ audit log entries.

Re-seed from scratch:

```bash
npm run seed -- --force
```

> After seeding, create auth users in Supabase dashboard and update `recruiters.auth_user_id` to match.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run seed` | Populate demo data |
| `npm run seed -- --force` | Clear and re-seed |

---

## Project Structure

```
src/
├── app/
│   ├── (dashboard)/          # Protected dashboard pages
│   │   ├── dashboard/        # Home — stats, realtime feed, quick links
│   │   ├── candidates/       # List + detail (tabbed: profile, CV, docs, messages)
│   │   ├── jobs/             # Jobs + detail
│   │   ├── clients/          # Clients + detail
│   │   ├── pipeline/         # Kanban drag-and-drop
│   │   ├── messages/         # Follow-up inbox
│   │   ├── interviews/       # Scheduler + tracker
│   │   ├── documents/        # Tracker + expiry warnings
│   │   ├── reports/          # AI shortlist builder + PDF download
│   │   ├── templates/        # Message template CRUD
│   │   ├── audit/            # Compliance audit log
│   │   └── settings/         # Agency + team settings
│   ├── api/
│   │   ├── ai/               # CV parsing, summary, match, message draft, report
│   │   ├── webhooks/         # n8n inbound: candidate intake
│   │   └── reports/          # Send shortlist trigger
│   └── login/
├── components/
│   ├── layout/               # Header (global search + mobile nav), Sidebar
│   ├── candidates/           # CandidateDetailClient, AddCandidateModal
│   ├── pipeline/             # KanbanBoard, KanbanColumn, KanbanCard
│   ├── messages/             # MessageComposer, MessageThread
│   ├── documents/            # DocumentUploader, DocumentChecklist, ExpiryWarnings
│   ├── interviews/           # InterviewScheduler, InterviewNotes
│   ├── reports/              # ShortlistBuilder, ReportPreview, ReportPDFGenerator
│   ├── dashboard/            # StatsCards, RecentActivity, DashboardClient (realtime)
│   └── ui/                   # shadcn/ui base primitives (do not edit)
└── lib/
    ├── supabase/             # Browser + server + service-role clients
    ├── openai/               # AI function wrappers
    ├── n8n/                  # Webhook trigger helper
    └── types/database.ts     # Full TypeScript types for all tables
```

---

## Environment Variables

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server only — never expose to browser |
| `OPENAI_API_KEY` | Yes | Server only |
| `N8N_WEBHOOK_URL` | Optional | Base URL of n8n instance |
| `N8N_WEBHOOK_SECRET` | Optional | Validates inbound webhook calls |
| `NEXT_PUBLIC_APP_URL` | Optional | For generating public links |

---

## Compliance Features

- **Audit log** — every action (recruiter or AI) logged with actor, timestamp, and details. Append-only.
- **AI never decides** — AI assists and summarises; every status change requires recruiter confirmation.
- **Status attribution** — every pipeline move records `status_changed_by` (recruiter UUID).
- **GDPR consent** — candidate consent tracked per record.

---

## n8n Webhook Integration

When a candidate submits a CV via WhatsApp or email, n8n posts to:

```
POST /api/webhooks/intake
x-webhook-secret: <your_secret>
{ full_name, email, phone, source, cv_url, agency_id }
```

New candidates appear in the dashboard automatically via Supabase Realtime.
