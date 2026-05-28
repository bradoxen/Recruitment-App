# n8n Workflow Reference Guide — AI Recruitment System

## OVERVIEW

This document lists all the n8n workflow templates you should import and adapt,
plus the custom workflows you need to build. The strategy is:

1. Import existing templates that handle 60-70% of what you need
2. Modify them to work with your Supabase database instead of Google Sheets
3. Build custom flows for the gaps

Your n8n instance connects to your Next.js app via webhooks in both directions:
- n8n → Next.js: n8n calls your API routes (e.g., /api/ai/parse-cv)
- Next.js → n8n: Your app triggers n8n webhooks (e.g., "send this WhatsApp message")

---

## EXISTING TEMPLATES TO IMPORT

### 1. CV Parsing & Applicant Tracking

**Template: Applicant Tracking with GPT-4 CV Parsing**
- URL: https://n8n.io/workflows/8751
- What it does: Form submission → AI parses CV → writes to spreadsheet → sends Gmail alerts
- What to modify:
  - Replace Google Sheets with Supabase nodes
  - Replace the form trigger with a Webhook trigger (your Next.js app sends data here)
  - Keep the OpenAI parsing logic but swap the prompt with yours
  - Add Supabase Storage upload for the CV file
  - Add audit_log write at the end

**Template: CV Screening with OpenAI**
- URL: https://n8n.io/workflows/2572
- What it does: Downloads CV from Supabase/Dropbox → sends to OpenAI → returns analysis
- What to modify: Already uses Supabase! Adapt the prompt and output schema

**Template: Job Application with AI and n8n Forms**
- URL: https://n8n.io/workflows/2579
- What it does: Multi-step form → validates CV → extracts data → sends to ATS
- Study for: The multi-form pattern and CV validation logic

**Template: CV Resume PDF Parsing with Multimodal Vision AI**
- URL: https://n8n.io/workflows/2416
- What it does: Converts PDF to image → uses vision AI to parse (defeats hidden prompt injection)
- Use for: Handling image-only/scanned CVs that text extraction can't read

### 2. WhatsApp Business Integration

**Template: AI WhatsApp Chatbot (text, voice, images, PDFs)**
- URL: https://n8n.io/workflows/3586
- What it does: Full WhatsApp bot handling text, voice, images, PDF documents
- What to modify:
  - Strip the chatbot logic — you don't want a conversational bot
  - Keep the WhatsApp trigger setup (Meta credentials, webhook config)
  - Keep the media download logic (for when candidates send documents via WhatsApp)
  - Route inbound messages to your candidate matching logic

**Template: Multi-Channel Customer Support (WhatsApp + Email)**
- URL: https://n8n.io/workflows/5194
- What it does: WhatsApp + email support with AI translation and priority detection
- Study for: The multi-channel routing pattern and how to handle different message types

**n8n Native WhatsApp Business Cloud Node**
- URL: https://n8n.io/integrations/whatsapp-business-cloud/
- Built-in trigger + send nodes — no template needed, just configure

### 3. Interview Scheduling

**Template: Appointment System with Supabase + AI**
- URL: https://n8n.io/workflows/11462
- What it does: Full appointment system (create, reschedule, cancel) with Supabase
- What to modify: Map to your interviews table schema, add recruiter notification

**Template: Interview Scheduling with Google Calendar + GPT-4o**
- URL: https://n8n.io/workflows/3363
- What it does: Conversational AI that checks calendar availability and books slots
- Study for: The Google Calendar availability checking pattern

**Template: Interview Scheduling with Sheets + Calendar + Gmail**
- URL: https://n8n.io/workflows/5001
- What it does: Monitors sheet → auto-picks next available slot → books calendar → sends invite
- What to modify: Replace Sheets with Supabase, use your interview table

**Template: HR Candidate Shortlisting with Calendly**
- URL: https://n8n.io/workflows/8528
- What it does: Filters candidates → sends advancement emails with Calendly links
- Study for: The Calendly link integration pattern

### 4. PDF/Report Generation

**Template: PDF Generation from HTML + Gmail + Supabase**
- URL: https://n8n.io/workflows/12554
- What it does: Webhook → loads HTML template → fills data → converts to PDF → emails + stores in Supabase
- What to modify: Use your report HTML template, pull candidate data from your tables

### 5. Full Recruitment Pipeline References (study, don't import directly)

**Template: End-to-End AI Hiring Pipeline**
- URL: https://n8n.io/workflows/4813
- Covers: Resume intake → GPT evaluation → approvals → assessments → interview scheduling
- WARNING: This template auto-ranks candidates — study the flow structure but DO NOT
  use the scoring/ranking logic. Your system must not auto-rank.

**Template: AI Recruitment System with Resume Screening + Outreach**
- URL: https://n8n.io/workflows/6609
- Covers: Webhook intake → PDF parsing → OpenAI evaluation → Google Sheets → Gmail → Slack
- Study for: The overall flow architecture

**Template: AI Talent Screener**
- URL: https://n8n.io/workflows/4055
- Covers: CV parsing + job fit evaluation + email notifications
- Study for: How they structure the evaluation output

---

## CUSTOM WORKFLOWS TO BUILD

### Flow 1: Application Intake Pipeline

```
┌─────────────────┐
│  Webhook Trigger │ ← Your Next.js app POSTs new candidate data
│  (POST /intake)  │
└────────┬────────┘
         │
    ┌────▼────┐
    │ Validate │ Check required fields (name, contact, CV)
    │  Fields  │
    └────┬────┘
         │
    ┌────▼──────────┐
    │ Upload CV to   │ Supabase Storage: candidates/{id}/cv.pdf
    │ Supabase Storage│
    └────┬──────────┘
         │
    ┌────▼──────────────┐
    │ Create Candidate   │ Supabase Insert → candidates table
    │ Record in DB       │ parse_status = 'pending'
    └────┬──────────────┘
         │
    ┌────▼──────────────┐
    │ Extract CV Text    │ pdf-parse or Code node
    └────┬──────────────┘
         │
    ┌────▼──────────────┐
    │ Call OpenAI:       │ GPT-4o with CV_PARSE_SYSTEM_PROMPT
    │ Parse CV           │ Returns structured JSON
    └────┬──────────────┘
         │
    ┌────▼──────────────┐
    │ Update Candidate   │ Write parsed fields to DB
    │ with Parsed Data   │ parse_status = 'parsed' or 'needs_review'
    └────┬──────────────┘
         │
    ┌────▼──────────────┐
    │ Generate AI Summary│ GPT-4o-mini with SUMMARY_PROMPT
    │ Write to ai_summary│
    └────┬──────────────┘
         │
    ┌────▼───────────┐
    │ Send Ack Message│ WhatsApp (if number exists) OR Email
    │ "We received    │ Use approved template
    │  your application"│
    └────┬───────────┘
         │
    ┌────▼──────────┐
    │ Write Audit Log│ actor_type: 'system', action: 'candidate_created'
    └───────────────┘
```

n8n Nodes needed:
- Webhook Trigger
- IF node (validate)
- Supabase node (Storage upload)
- Supabase node (Insert candidate)
- Code node (PDF text extraction)
- OpenAI node (parse CV)
- Supabase node (Update candidate)
- OpenAI node (generate summary)
- IF node (has WhatsApp number?)
- WhatsApp Business Cloud node (send template)
- Gmail node (send email — fallback)
- Supabase node (Insert audit_log)

### Flow 2: Follow-up Message Delivery

```
Webhook Trigger (from Next.js: recruiter approved a message)
→ Receive: { follow_up_id, candidate_id, channel, message_body }
→ Fetch candidate from Supabase (get phone/email)
→ IF channel = 'whatsapp':
    → WhatsApp Business Cloud: Send Message
    → Update follow_up.status = 'sent', set sent_at
→ IF channel = 'email':
    → Gmail: Send Email
    → Update follow_up.status = 'sent', set sent_at
→ On Error: Update follow_up.status = 'failed', set error_message
→ Write audit_log
```

### Flow 3: WhatsApp Inbound Handler

```
WhatsApp Business Cloud Trigger (incoming message)
→ Extract: sender phone, message text, media attachments
→ Supabase: Query candidates WHERE whatsapp_number = sender
→ IF candidate found:
    → Insert follow_up record (direction: 'inbound')
    → IF has media attachment:
        → Download media via WhatsApp API
        → Upload to Supabase Storage
        → Insert document record (type based on file extension)
    → Update any outbound follow_ups with status 'sent' → 'replied'
→ IF candidate NOT found:
    → Create minimal candidate record (phone only, source: 'whatsapp')
    → Send reply: "Thanks for reaching out! Please apply at [form_url]"
→ Write audit_log
```

### Flow 4: Document Request

```
Webhook Trigger (recruiter clicks "Request Documents")
→ Receive: { candidate_id, documents_needed[], job_id }
→ Fetch candidate from Supabase
→ Generate upload form URL (Tally or your own form with candidate_id param)
→ Build message listing required documents
→ IF candidate has WhatsApp:
    → Send WhatsApp with document list + upload link
→ ALWAYS send email with document list + upload link (backup)
→ Insert follow_up records
→ Write audit_log
```

### Flow 5: Interview Reminders (Scheduled)

```
Schedule Trigger (every 60 minutes)
→ Supabase: Query interviews WHERE
    status = 'scheduled' AND
    (scheduled_at BETWEEN now AND now+24h AND reminder_sent_24h = false)
    OR
    (scheduled_at BETWEEN now AND now+1h AND reminder_sent_1h = false)
→ For each interview:
    → Fetch candidate
    → Send WhatsApp reminder (approved template with date/time/link)
    → Send email reminder
    → Update reminder_sent flag
→ Write audit_log for each
```

### Flow 6: Document Expiry Monitor (Daily)

```
Schedule Trigger (daily at 8:00 AM)
→ Supabase: Query documents WHERE
    expiry_date BETWEEN now AND now+30days
    AND verification_status != 'expired'
→ Group results by candidate_id
→ For each candidate:
    → Fetch assigned recruiter
    → Build alert: "Candidate X has N documents expiring within 30 days"
    → Send email to recruiter
→ Supabase: Update documents WHERE expiry_date < now
    → Set verification_status = 'expired'
→ Write audit_log
```

### Flow 7: Daily Recruiter Digest

```
Schedule Trigger (daily at 8:00 AM)
→ Supabase: Fetch all active recruiters
→ For each recruiter:
    → Query: new candidates assigned in last 24h (count + names)
    → Query: follow_ups with status 'sent' older than 48h (awaiting reply)
    → Query: interviews scheduled today
    → Query: documents expiring within 7 days for their candidates
    → Call OpenAI: generate a brief 3-sentence daily summary
    → Send email with the digest
```

### Flow 8: Client Report Delivery

```
Webhook Trigger (recruiter clicks "Send Report to Client")
→ Receive: { report_html, client_id, job_id, pdf_url }
→ Fetch client details from Supabase
→ Build email with:
    → Subject: "Candidate Shortlist — [Job Title] — [Agency Name]"
    → Body: Brief intro + attached PDF
→ Send via Gmail to client primary_contact_email
→ Write audit_log (actor_type: 'recruiter')
→ Update applications in shortlist: status = 'submitted_to_client'
```

---

## SETUP CHECKLIST FOR N8N

1. [ ] Install n8n self-hosted (Docker on Hetzner/DigitalOcean VPS)
2. [ ] Set up HTTPS with Caddy reverse proxy
3. [ ] Configure credentials:
   - [ ] Supabase (API URL + service_role key)
   - [ ] OpenAI (API key)
   - [ ] Gmail (OAuth2)
   - [ ] WhatsApp Business Cloud (App ID, App Secret, phone number ID, access token)
   - [ ] Calendly (API key) — if using
4. [ ] Import template workflows (modify for your schema)
5. [ ] Build custom workflows (Flows 1-8 above)
6. [ ] Set up error handling:
   - [ ] Every flow has an Error Trigger workflow
   - [ ] Errors post to a Slack channel or send email alert
7. [ ] Test each flow end-to-end
8. [ ] Activate scheduled flows (reminders, expiry checks, digests)

---

## CREDENTIAL SETUP NOTES

### WhatsApp Business API (Critical — start this first, takes days)

1. Create Meta Business Account at business.facebook.com
2. Create Meta Developer App at developers.facebook.com
3. Add WhatsApp product to the app
4. Get a test phone number (Meta provides one for free)
5. Submit message templates for approval:
   - "application_received": "Hi {{1}}, thank you for applying to {{2}}. We've received your CV and a recruiter will review it shortly."
   - "document_request": "Hi {{1}}, we need the following documents for your application: {{2}}. Please upload them here: {{3}}"
   - "interview_reminder": "Hi {{1}}, this is a reminder of your interview for {{2}} scheduled on {{3}} at {{4}}. {{5}}"
   - "status_update": "Hi {{1}}, we have an update on your application for {{2}}: {{3}}. {{4}}"
   - "follow_up": "Hi {{1}}, just checking in regarding your application for {{2}}. {{3}}"
6. Template approval takes 24-72 hours — submit ALL templates on day 1
7. Configure webhook in Meta Developer Console → point to your n8n WhatsApp trigger URL
8. Verify webhook with the verify token n8n provides

### Supabase
- Use the service_role key in n8n (bypasses RLS)
- Use the anon key + auth in the Next.js frontend
- Both available in Supabase Dashboard → Settings → API

### Gmail
- Use OAuth2 (not app passwords)
- In n8n: Credentials → Google OAuth2 → follow the flow
- Need to enable Gmail API in Google Cloud Console

### Calendly
- API key from Calendly → Integrations → API
- Or use webhook-only: Calendly → Webhooks → point to your n8n endpoint
