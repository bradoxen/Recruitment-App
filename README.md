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

### 3. Run the database migrations

Run **both** migration files in Supabase SQL Editor in order:

**Migration 1** — `supabase/migration_001_initial_schema.sql`
- Creates all tables, enums, indexes, and base RLS policies

**Migration 2** — `supabase/migration_002_fix_rls.sql`
- Adds missing RLS policies for `agencies`, `consents`, recruiter writes, and repairs `WITH CHECK` clauses on all tables so INSERT/UPDATE work correctly

> Both files are in the `supabase/` folder. Copy each into **Supabase → SQL Editor → New query** and click Run.

### 4. Create the first admin user

1. Go to **Supabase → Authentication → Users** → Add User
2. Enter your email and a password
3. Note the UUID — the seed script will link it automatically

### 5. Load demo data (recommended)

```bash
npm run seed
```

The seed script:
- Detects your Supabase auth users automatically
- Creates ProStaff International agency with 4 recruiters, 3 clients, 10 jobs, 50 candidates, 30 applications, and 210+ audit log entries
- Links the first auth user as the admin recruiter so you can log in immediately

Re-seed from scratch:

```bash
npm run seed -- --force
```

### 6. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with the email you created in step 4.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run seed` | Populate demo data (links your auth user automatically) |
| `npm run seed -- --force` | Clear all data and re-seed |
| `npm test` | Run Playwright E2E tests (headless) |
| `npm run test:headed` | Run tests with browser visible |
| `npm run test:ui` | Open Playwright interactive UI |
| `npm run test:report` | Open last test report in browser |

---

## Running E2E Tests

The test suite uses [Playwright](https://playwright.dev) and covers all 13 pages and 154 test cases.

### 1. Create `.env.test`

```bash
copy .env.test.example .env.test
```

The default seed credentials are already filled in:

```env
TEST_EMAIL=admin@prostaff.com
TEST_PASSWORD=1234
```

Change these if you used different credentials when creating your Supabase auth user.

### 2. Run the tests

Playwright will start the dev server automatically if one isn't already running:

```bash
npm test
```

Or start the dev server yourself first (faster startup, no waiting):

```bash
# Terminal 1
npm run dev

# Terminal 2
npm test
```

Playwright detects the existing server on port 3000 and skips starting a new one (`reuseExistingServer: true`).

### 3. Other test modes

```bash
npm run test:headed   # watch the browser while tests run
npm run test:ui       # Playwright's interactive UI with time-travel debugging
npm run test:report   # open the HTML report from the last run
```

> **Note:** Run `npm run seed` before testing so the database has the expected seed data (50 candidates, 10 jobs, 3 clients, 5 templates, 210+ audit log entries).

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

---

## Troubleshooting

### Pages show empty data or "Account not configured"

RLS (Row Level Security) policies control what each user can see. If data isn't loading:

1. Make sure you ran **both** migration files (see Setup step 3)
2. Check that your auth user is linked to a recruiter record:

```sql
-- Run in Supabase SQL Editor
SELECT r.full_name, r.email, r.role, r.auth_user_id, a.name AS agency
FROM recruiters r
JOIN agencies a ON a.id = r.agency_id
WHERE r.auth_user_id IS NOT NULL;
```

If this returns empty, your auth user isn't linked. Fix it with:

```sql
-- Replace YOUR-AUTH-UUID with your UUID from Supabase → Authentication → Users
UPDATE recruiters
SET auth_user_id = 'YOUR-AUTH-UUID'
WHERE email = 'your-login-email@example.com';
```

Or re-run the seed — it auto-links the first auth user:

```bash
npm run seed -- --force
```

### Debug endpoint

While running locally, visit `/api/debug/me` after logging in to see:
- Your auth user ID and email
- Whether a recruiter record is linked
- Record counts per table

### Seed linked the wrong user

The seed links the **first** auth user returned by Supabase. If you have multiple auth users and the wrong one was linked, either:
- Delete the other auth users from Supabase → Authentication → Users, then re-seed
- Or run the manual SQL above to link your specific UUID
