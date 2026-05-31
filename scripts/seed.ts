/**
 * Demo seed script — populates ProStaff with realistic demo data.
 * Run: npm run seed
 * Force re-seed: npm run seed -- --force
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'
import { randomUUID } from 'crypto'

// ── Load .env.local ──────────────────────────────────────────────────────────
try {
  const envPath = join(process.cwd(), '.env.local')
  const lines = readFileSync(envPath, 'utf8').split('\n')
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    const val = trimmed.slice(eqIdx + 1).trim()
    if (key && !process.env[key]) process.env[key] = val
  }
} catch { /* env file missing — rely on process env */ }

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('❌  Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const FORCE = process.argv.includes('--force')

// ── Helpers ──────────────────────────────────────────────────────────────────
function uuid() { return randomUUID() }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }
function rand(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min }
function daysAgo(n: number): string {
  const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString()
}
function daysFromNow(n: number): string {
  const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString()
}
function dateStrDaysFromNow(n: number): string {
  return daysFromNow(n).split('T')[0]
}

async function insert<T extends object>(table: string, rows: T | T[], logLabel?: string) {
  const arr = Array.isArray(rows) ? rows : [rows]
  if (arr.length === 0) return []
  const { data, error } = await supabase.from(table).insert(arr).select('id')
  if (error) { console.error(`  ✗ ${table}:`, error.message); return [] }
  if (logLabel) console.log(`  ✓ ${arr.length} ${logLabel}`)
  return (data ?? []) as { id: string }[]
}

async function upsert<T extends object>(table: string, rows: T | T[], onConflict: string) {
  const arr = Array.isArray(rows) ? rows : [rows]
  const { data, error } = await supabase.from(table).upsert(arr, { onConflict }).select('id')
  if (error) { console.error(`  ✗ upsert ${table}:`, error.message); return [] }
  return (data ?? []) as { id: string }[]
}

// ── Data definitions ─────────────────────────────────────────────────────────

const AGENCY_ID     = uuid()
const RECRUITER_IDS = [uuid(), uuid(), uuid(), uuid()]
const CLIENT_IDS    = [uuid(), uuid(), uuid()]
const JOB_IDS       = Array.from({ length: 10 }, uuid)
const CANDIDATE_IDS = Array.from({ length: 50 }, uuid)
const TEMPLATE_IDS  = Array.from({ length: 5 }, uuid)

// RECRUITERS is built inside seed() after resolving the primary auth user

// ── Agency ───────────────────────────────────────────────────────────────────
const AGENCY = {
  id: AGENCY_ID,
  name: 'ProStaff International',
  slug: 'prostaff-international',
  email: 'admin@prostaff.com',
  phone: '+971 4 123 4567',
  country: 'UAE',
  city: 'Dubai',
  website: 'https://prostaff.com',
  settings: {},
}

// RECRUITERS is constructed in seed() after resolving the primary auth user
function buildRecruiters(primaryUserId: string, primaryEmail: string) {
  return [
    { id: RECRUITER_IDS[0], agency_id: AGENCY_ID, auth_user_id: primaryUserId, full_name: 'Sarah Khan',      email: primaryEmail,             role: 'admin',     is_active: true },
    { id: RECRUITER_IDS[1], agency_id: AGENCY_ID, auth_user_id: null,          full_name: 'Ahmed Al-Rashid', email: 'ahmed@prostaff.com',     role: 'recruiter', is_active: true },
    { id: RECRUITER_IDS[2], agency_id: AGENCY_ID, auth_user_id: null,          full_name: 'Maria Santos',    email: 'maria@prostaff.com',     role: 'recruiter', is_active: true },
    { id: RECRUITER_IDS[3], agency_id: AGENCY_ID, auth_user_id: null,          full_name: 'James Wilson',    email: 'james@prostaff.com',     role: 'recruiter', is_active: true },
  ]
}

// ── Clients ──────────────────────────────────────────────────────────────────
const CLIENTS = [
  {
    id: CLIENT_IDS[0], agency_id: AGENCY_ID,
    company_name: 'Al Rashid Medical Group', industry: 'Healthcare',
    country: 'Saudi Arabia', city: 'Riyadh',
    primary_contact_name: 'Dr. Faisal Al-Rashid', primary_contact_email: 'faisal@alrashidmed.com',
    primary_contact_phone: '+966 11 234 5678',
    placement_fee_type: 'percentage', placement_fee_value: 15, payment_terms_days: 30,
    portal_access_enabled: false, secondary_contacts: [],
    notes: 'Leading healthcare group in KSA. Prefer DHA/MOH licensed candidates.',
  },
  {
    id: CLIENT_IDS[1], agency_id: AGENCY_ID,
    company_name: 'Gulf Construction Corp', industry: 'Construction',
    country: 'UAE', city: 'Abu Dhabi',
    primary_contact_name: 'Eng. Omar Hassan', primary_contact_email: 'omar@gulfconstruction.com',
    primary_contact_phone: '+971 2 345 6789',
    placement_fee_type: 'flat', placement_fee_value: 2000, payment_terms_days: 45,
    portal_access_enabled: false, secondary_contacts: [],
    notes: 'Active in oil & gas construction projects. Require valid GCC safety cards.',
  },
  {
    id: CLIENT_IDS[2], agency_id: AGENCY_ID,
    company_name: 'TechBridge Solutions', industry: 'IT',
    country: 'UK', city: 'London',
    primary_contact_name: 'David Chen', primary_contact_email: 'david@techbridge.co.uk',
    primary_contact_phone: '+44 20 7123 4567',
    placement_fee_type: 'percentage', placement_fee_value: 18, payment_terms_days: 30,
    portal_access_enabled: false, secondary_contacts: [],
    notes: 'Fast-growing UK tech firm. Open to remote candidates across EU/Asia.',
  },
]

// ── Jobs ─────────────────────────────────────────────────────────────────────
const JOBS = [
  // Al Rashid Medical
  { id: JOB_IDS[0], agency_id: AGENCY_ID, client_id: CLIENT_IDS[0], title: 'Registered Nurse (ICU)', role_category: 'Healthcare', location_country: 'Saudi Arabia', location_city: 'Riyadh', vacancies: 5, salary_min: 8000, salary_max: 12000, salary_currency: 'SAR', contract_type: 'permanent', min_experience_years: 3, required_skills: ['ICU nursing', 'BLS', 'ACLS', 'patient assessment', 'ventilator management'], required_certifications: ['DHA License', 'BLS', 'ACLS'], required_languages: ['English'], documents_required: ['cv','passport','education_certificate','certification','medical','police_clearance'], status: 'open', priority: 'high', assigned_recruiter_id: RECRUITER_IDS[1], deadline_date: dateStrDaysFromNow(45), job_description_full: 'We are looking for experienced ICU nurses for our critical care units in Riyadh. Candidates must hold a valid DHA license or be eligible for licensing.' },
  { id: JOB_IDS[1], agency_id: AGENCY_ID, client_id: CLIENT_IDS[0], title: 'Physiotherapist', role_category: 'Healthcare', location_country: 'Saudi Arabia', location_city: 'Jeddah', vacancies: 3, salary_min: 7000, salary_max: 10000, salary_currency: 'SAR', contract_type: 'permanent', min_experience_years: 2, required_skills: ['musculoskeletal therapy', 'rehabilitation', 'sports injury', 'manual therapy'], required_certifications: ['MOH License'], required_languages: ['English', 'Arabic'], documents_required: ['cv','passport','education_certificate','certification','medical','police_clearance'], status: 'open', priority: 'medium', assigned_recruiter_id: RECRUITER_IDS[2] },
  { id: JOB_IDS[2], agency_id: AGENCY_ID, client_id: CLIENT_IDS[0], title: 'Medical Lab Technician', role_category: 'Healthcare', location_country: 'Saudi Arabia', location_city: 'Riyadh', vacancies: 2, salary_min: 5000, salary_max: 7500, salary_currency: 'SAR', contract_type: 'permanent', min_experience_years: 1, required_skills: ['haematology', 'biochemistry', 'microbiology', 'PCR', 'blood banking'], required_certifications: ['ASCP'], required_languages: ['English'], documents_required: ['cv','passport','education_certificate','certification','medical','police_clearance'], status: 'open', priority: 'medium', assigned_recruiter_id: RECRUITER_IDS[1] },
  { id: JOB_IDS[3], agency_id: AGENCY_ID, client_id: CLIENT_IDS[0], title: 'Staff Nurse (Emergency)', role_category: 'Healthcare', location_country: 'Saudi Arabia', location_city: 'Dammam', vacancies: 4, salary_min: 7500, salary_max: 11000, salary_currency: 'SAR', contract_type: 'permanent', min_experience_years: 2, required_skills: ['emergency care', 'triage', 'ACLS', 'trauma nursing', 'IV therapy'], required_certifications: ['Prometric', 'ACLS'], required_languages: ['English'], documents_required: ['cv','passport','education_certificate','certification','medical','police_clearance'], status: 'open', priority: 'urgent', assigned_recruiter_id: RECRUITER_IDS[2] },
  // Gulf Construction
  { id: JOB_IDS[4], agency_id: AGENCY_ID, client_id: CLIENT_IDS[1], title: 'Site Electrical Engineer', role_category: 'Engineering', location_country: 'UAE', location_city: 'Abu Dhabi', vacancies: 2, salary_min: 12000, salary_max: 18000, salary_currency: 'AED', contract_type: 'contract', min_experience_years: 5, required_skills: ['HV/LV systems', 'AutoCAD Electrical', 'IEC standards', 'commissioning', 'testing'], required_certifications: ['UAE PQR', 'BS7671'], required_languages: ['English'], documents_required: ['cv','passport','trade_certificate','safety_card','medical'], status: 'open', priority: 'high', assigned_recruiter_id: RECRUITER_IDS[3] },
  { id: JOB_IDS[5], agency_id: AGENCY_ID, client_id: CLIENT_IDS[1], title: 'Structural Steel Welder', role_category: 'Trades', location_country: 'UAE', location_city: 'Abu Dhabi', vacancies: 8, salary_min: 4500, salary_max: 7000, salary_currency: 'AED', contract_type: 'contract', min_experience_years: 3, required_skills: ['SMAW', 'FCAW', 'pipe welding', 'structural welding', 'reading blueprints'], required_certifications: ['AWS D1.1', '3G/4G certification'], required_languages: ['English'], documents_required: ['cv','passport','trade_certificate','safety_card','medical'], status: 'open', priority: 'urgent', assigned_recruiter_id: RECRUITER_IDS[1] },
  { id: JOB_IDS[6], agency_id: AGENCY_ID, client_id: CLIENT_IDS[1], title: 'HSE Officer', role_category: 'Health & Safety', location_country: 'UAE', location_city: 'Dubai', vacancies: 1, salary_min: 9000, salary_max: 14000, salary_currency: 'AED', contract_type: 'permanent', min_experience_years: 4, required_skills: ['risk assessment', 'incident investigation', 'permit to work', 'COSHH', 'toolbox talks'], required_certifications: ['NEBOSH International', 'IOSH'], required_languages: ['English'], documents_required: ['cv','passport','trade_certificate','safety_card','medical'], status: 'open', priority: 'medium', assigned_recruiter_id: RECRUITER_IDS[3] },
  // TechBridge
  { id: JOB_IDS[7], agency_id: AGENCY_ID, client_id: CLIENT_IDS[2], title: 'Full Stack Developer', role_category: 'Technology', location_country: 'UK', location_city: 'London', vacancies: 3, salary_min: 55000, salary_max: 80000, salary_currency: 'GBP', contract_type: 'permanent', min_experience_years: 3, required_skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'REST APIs', 'Git'], required_certifications: [], required_languages: ['English'], documents_required: ['cv','education_certificate','certification'], status: 'open', priority: 'high', assigned_recruiter_id: RECRUITER_IDS[2] },
  { id: JOB_IDS[8], agency_id: AGENCY_ID, client_id: CLIENT_IDS[2], title: 'DevOps Engineer', role_category: 'Technology', location_country: 'UK', location_city: 'London', vacancies: 1, salary_min: 65000, salary_max: 90000, salary_currency: 'GBP', contract_type: 'permanent', min_experience_years: 4, required_skills: ['AWS', 'Kubernetes', 'Terraform', 'CI/CD', 'Docker', 'Linux', 'Helm'], required_certifications: ['AWS Solutions Architect', 'CKA'], required_languages: ['English'], documents_required: ['cv','education_certificate','certification'], status: 'open', priority: 'high', assigned_recruiter_id: RECRUITER_IDS[3] },
  { id: JOB_IDS[9], agency_id: AGENCY_ID, client_id: CLIENT_IDS[2], title: 'QA Lead', role_category: 'Technology', location_country: 'UK', location_city: 'London', vacancies: 1, salary_min: 55000, salary_max: 75000, salary_currency: 'GBP', contract_type: 'permanent', min_experience_years: 5, required_skills: ['Selenium', 'Cypress', 'Jest', 'CI/CD', 'Agile', 'JIRA', 'test planning'], required_certifications: ['ISTQB'], required_languages: ['English'], documents_required: ['cv','education_certificate','certification'], status: 'on_hold', priority: 'medium', assigned_recruiter_id: RECRUITER_IDS[2] },
]

// ── Candidates (50) ──────────────────────────────────────────────────────────

const HC_SUMMARIES = [
  'Experienced ICU nurse with over {exp} years in critical care settings across the Philippines. Holds active BLS and ACLS certifications and has worked with ventilated patients in high-acuity units. Proactive communicator with strong bedside manner.',
  'Dedicated registered nurse from India with {exp} years of clinical experience in emergency and general ward settings. Currently holds a valid DHA license and ACLS certification. Seeking ICU roles in Saudi Arabia.',
  'Physiotherapist with {exp} years of experience in musculoskeletal and post-surgical rehabilitation. Has worked in both hospital and private clinic settings. Experienced with elderly patients and post-stroke recovery programmes.',
  'Medical laboratory technician from Pakistan with {exp} years of experience in clinical biochemistry and haematology. Holds ASCP certification and has worked in ISO-accredited laboratories.',
  'Emergency nurse with {exp} years of critical care experience. Adept at triage, IV insertion, and trauma management. Holds Prometric and ACLS certifications. Has worked with multinational teams in Dubai.',
]

const CONST_SUMMARIES = [
  'Structural steel welder with {exp} years of experience in oil & gas and offshore construction projects. Holds AWS D1.1 qualification with 3G and 4G position certifications. Experienced in carbon steel and stainless steel welding.',
  'Electrical engineer with {exp} years of experience in HV/LV installations across UAE construction projects. Proficient in AutoCAD Electrical and holds UAE PQR certification. Available for immediate mobilisation.',
  'HSE officer with {exp} years of experience in large-scale construction and oil & gas environments. Holds NEBOSH International General Certificate and IOSH Managing Safely. Zero LTI record in last two postings.',
]

const IT_SUMMARIES = [
  'Full-stack developer with {exp} years of experience building scalable web applications using React and Node.js. Has shipped production systems serving 100,000+ users. Confident with TypeScript, PostgreSQL, and AWS.',
  'DevOps engineer with {exp} years of experience automating deployments on AWS using Terraform and Kubernetes. Holds AWS Solutions Architect Associate and CKA certifications. Open to senior roles.',
  'QA lead with {exp} years of experience building automated test frameworks in Cypress and Selenium. Has led QA teams of 5+ engineers. Certified ISTQB and experienced with Agile/Scrum.',
]

interface CandidateRow {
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
  primary_role: string | null
  years_experience: number | null
  skills: string[]
  languages: object[]
  education: object[]
  work_history: object[]
  certifications: object[]
  expected_salary: number | null
  salary_currency: string | null
  availability_date: string | null
  notice_period: string | null
  source: string
  parse_status: string
  current_status: string
  ai_summary: string | null
  consent_data_processing: boolean
  tags: string[]
}

function makeCandidate(
  id: string,
  name: string,
  nationality: string,
  country: string,
  role: string,
  exp: number,
  skills: string[],
  certs: string[],
  langs: string[],
  salaryMin: number,
  salaryMax: number,
  currency: string,
  source: string,
  parseStatus: string,
  summaryTemplate: string | null,
  i: number,
): CandidateRow {
  const parts = name.split(' ')
  const firstName = parts[0]
  const lastName = parts.slice(1).join(' ')
  const emailSafe = name.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z.]/g, '')
  const hasEmail = !['whatsapp', 'walk_in'].includes(source) || Math.random() > 0.5

  return {
    id,
    agency_id: AGENCY_ID,
    full_name: name,
    first_name: firstName,
    last_name: lastName,
    email: hasEmail ? `${emailSafe}${i}@gmail.com` : null,
    phone: `+${rand(1,99)} ${rand(100,999)} ${rand(1000000,9999999)}`,
    whatsapp_number: source === 'whatsapp' ? `+${rand(1,99)} ${rand(100,999)} ${rand(1000000,9999999)}` : null,
    nationality,
    current_country: country,
    current_city: ['Dubai', 'Manila', 'Riyadh', 'Mumbai', 'Karachi', 'Cairo', 'Lagos', 'Kathmandu'][i % 8],
    primary_role: role,
    years_experience: exp,
    skills,
    languages: langs.map((l, li) => ({ language: l, proficiency: li === 0 ? 'Fluent' : 'Conversational' })),
    education: [{
      degree: ['Bachelor of Science', 'Bachelor of Engineering', 'Diploma'][i % 3],
      institution: ['University of Manila', 'University of Mumbai', 'Cairo University', 'University of Karachi', 'University of Lagos'][i % 5],
      year: String(2024 - exp - rand(0, 3)),
    }],
    work_history: [{
      title: role,
      company: ['Al Futtaim Hospital', 'Aramco Medical Centre', 'Dubai Health Authority', 'Apollo Healthcare', 'Manipal Hospitals', 'National Oil Company', 'Jacobs Engineering', 'Tech Mahindra', 'Infosys'][i % 9],
      start: `${2024 - exp}-01`,
      end: 'Present',
      summary: `${exp} years of experience as ${role}.`,
    }],
    certifications: certs.map((c) => ({ name: c, issuer: 'Certifying Body', year: String(2024 - rand(0, 3)), expiry: null })),
    expected_salary: rand(salaryMin, salaryMax),
    salary_currency: currency,
    availability_date: daysFromNow(rand(30, 90)).split('T')[0],
    notice_period: pick(['Immediate', '1 month', '2 months', '3 months']),
    source,
    parse_status: parseStatus,
    current_status: parseStatus === 'pending' ? 'new' : 'active',
    ai_summary: summaryTemplate ? summaryTemplate.replace('{exp}', String(exp)) : null,
    consent_data_processing: true,
    tags: [],
  }
}

function buildCandidates(): CandidateRow[] {
  const sources = ['whatsapp','email','job_board','job_board','referral','referral','walk_in','manual_upload','manual_upload','manual_upload']
  const parseStatuses = ['parsed','parsed','parsed','parsed','parsed','parsed','parsed','parsed','needs_review','pending']

  // Healthcare (0-19)
  const hcNames = [
    ['Maria Cruz', 'Filipino', 'Philippines'],
    ['Fatima Ahmed', 'Egyptian', 'Egypt'],
    ['Priya Sharma', 'Indian', 'India'],
    ['Grace Okafor', 'Nigerian', 'Nigeria'],
    ['Noor Al-Hussein', 'Jordanian', 'Jordan'],
    ['Reshma Gurung', 'Nepali', 'Nepal'],
    ['Lakshmi Perera', 'Sri Lankan', 'Sri Lanka'],
    ['Aileen Santos', 'Filipino', 'Philippines'],
    ['Yasmin Hassan', 'Egyptian', 'Egypt'],
    ['Rowena Dela Cruz', 'Filipino', 'Philippines'],
    ['Anjali Nair', 'Indian', 'India'],
    ['Sadia Islam', 'Bangladeshi', 'Bangladesh'],
    ['Amna Khalil', 'Lebanese', 'Lebanon'],
    ['Radhika Patel', 'Indian', 'India'],
    ['Josephine Mutua', 'Kenyan', 'Kenya'],
    ['Hana Mizuki', 'Japanese', 'Japan'],
    ['Camille Dubois', 'French', 'France'],
    ['Elena Romanova', 'Russian', 'Russia'],
    ['Tatenda Moyo', 'Zimbabwean', 'Zimbabwe'],
    ['Sana Batool', 'Pakistani', 'Pakistan'],
  ]
  const hcRoles   = ['Registered Nurse (ICU)', 'Staff Nurse', 'Physiotherapist', 'Medical Lab Technician', 'Emergency Nurse']
  const hcSkills  = [['ICU nursing','BLS','ACLS','ventilator management'],['patient assessment','IV therapy','medication administration'],['rehabilitation','manual therapy','musculoskeletal'],['haematology','biochemistry','PCR','blood banking']]
  const hcCerts   = [['DHA License','BLS','ACLS'],['MOH License','BLS'],['NCLEX-RN','ACLS'],['Prometric','ACLS'],['ASCP']]

  // Construction (20-34)
  const constNames = [
    ['Rajesh Kumar', 'Indian', 'India'],
    ['Mohammad Imran', 'Pakistani', 'Pakistan'],
    ['Abdul Rahman', 'Bangladeshi', 'Bangladesh'],
    ['Pedro Santos', 'Filipino', 'Philippines'],
    ['Emmanuel Obi', 'Nigerian', 'Nigeria'],
    ['Binod Thapa', 'Nepali', 'Nepal'],
    ['Suresh Yadav', 'Indian', 'India'],
    ['Hassan Ali', 'Pakistani', 'Pakistan'],
    ['Babatunde Adeyemi', 'Nigerian', 'Nigeria'],
    ['Ramesh Prasad', 'Indian', 'India'],
    ['Muhammad Shahid', 'Pakistani', 'Pakistan'],
    ['Dipak Adhikari', 'Nepali', 'Nepal'],
    ['Carlos Reyes', 'Filipino', 'Philippines'],
    ['Olawale Adesanya', 'Nigerian', 'Nigeria'],
    ['Janak Bahadur', 'Nepali', 'Nepal'],
  ]
  const constRoles  = ['Structural Steel Welder', 'Site Electrical Engineer', 'HSE Officer', 'Construction Foreman', 'Scaffolder']
  const constSkills = [['SMAW','FCAW','pipe welding','structural welding'],['HV/LV systems','AutoCAD Electrical','IEC standards'],['risk assessment','COSHH','permit to work','incident investigation']]
  const constCerts  = [['AWS D1.1','3G/4G certification'],['UAE PQR','BS7671'],['NEBOSH','IOSH Managing Safely'],['CSCS Gold','IPAF','PASMA']]

  // IT (35-49)
  const itNames = [
    ['Arjun Patel', 'Indian', 'India'],
    ['Wei Chen', 'Chinese', 'China'],
    ['Carlos Rodriguez', 'Spanish', 'Spain'],
    ['Olga Petrov', 'Ukrainian', 'Ukraine'],
    ['Amara Kone', 'Ivorian', 'Ivory Coast'],
    ['Yusuf Adebayo', 'Nigerian', 'Nigeria'],
    ['Tanvir Hossain', 'Bangladeshi', 'Bangladesh'],
    ['Divya Menon', 'Indian', 'India'],
    ['Ahmed Mostafa', 'Egyptian', 'Egypt'],
    ['Sofia Fernandez', 'Argentine', 'Argentina'],
    ['Chidi Okonkwo', 'Nigerian', 'Nigeria'],
    ['Linh Nguyen', 'Vietnamese', 'Vietnam'],
    ['Akash Sharma', 'Indian', 'India'],
    ['Fatou Diallo', 'Senegalese', 'Senegal'],
    ['Marcin Kowalski', 'Polish', 'Poland'],
  ]
  const itRoles  = ['Full Stack Developer', 'DevOps Engineer', 'QA Lead', 'Backend Developer', 'Frontend Developer']
  const itSkills = [['React','Node.js','TypeScript','PostgreSQL','REST APIs'],['AWS','Kubernetes','Terraform','CI/CD','Docker'],['Selenium','Cypress','Jest','JIRA','test automation'],['Python','FastAPI','MongoDB','Redis','microservices']]
  const itCerts  = [['AWS Solutions Architect'],['CKA','Docker Certified'],['ISTQB'],['Google Cloud Professional'],['Scrum Master']]

  const candidates: CandidateRow[] = []

  for (let i = 0; i < 50; i++) {
    const parseStatus = i < 3 ? 'pending' : i < 5 ? 'failed' : i < 10 ? 'needs_review' : 'parsed'
    const source = sources[i % sources.length]
    const exp = rand(1, 12)

    if (i < 20) {
      const [name, nat, country] = hcNames[i]
      const role  = hcRoles[i % hcRoles.length]
      const skills = hcSkills[i % hcSkills.length]
      const certs  = hcCerts[i % hcCerts.length]
      const summary = (parseStatus === 'parsed' && i < 15) ? HC_SUMMARIES[i % HC_SUMMARIES.length] : null
      candidates.push(makeCandidate(CANDIDATE_IDS[i], name, nat, country, role, exp, skills, certs, ['English', 'Arabic'], rand(5000, 12000), rand(12001, 18000), 'SAR', source, parseStatus, summary, i))
    } else if (i < 35) {
      const [name, nat, country] = constNames[i - 20]
      const role   = constRoles[(i - 20) % constRoles.length]
      const skills = constSkills[(i - 20) % constSkills.length]
      const certs  = constCerts[(i - 20) % constCerts.length]
      const summary = (parseStatus === 'parsed' && i < 32) ? CONST_SUMMARIES[(i - 20) % CONST_SUMMARIES.length] : null
      candidates.push(makeCandidate(CANDIDATE_IDS[i], name, nat, country, role, exp, skills, certs, ['English'], rand(3000, 8000), rand(8001, 15000), 'AED', source, parseStatus, summary, i))
    } else {
      const [name, nat, country] = itNames[i - 35]
      const role   = itRoles[(i - 35) % itRoles.length]
      const skills = itSkills[(i - 35) % itSkills.length]
      const certs  = itCerts[(i - 35) % itCerts.length]
      const summary = (parseStatus === 'parsed') ? IT_SUMMARIES[(i - 35) % IT_SUMMARIES.length] : null
      candidates.push(makeCandidate(CANDIDATE_IDS[i], name, nat, country, role, exp, skills, certs, ['English'], rand(40000, 70000), rand(70001, 95000), 'GBP', source, parseStatus, summary, i))
    }
  }

  return candidates
}

// ── Applications ─────────────────────────────────────────────────────────────
const APP_STATUSES = [
  ...Array(5).fill('applied'),
  ...Array(5).fill('screening'),
  ...Array(5).fill('shortlisted'),
  ...Array(3).fill('interview_scheduled'),
  ...Array(3).fill('interviewed'),
  ...Array(3).fill('submitted_to_client'),
  ...Array(2).fill('client_approved'),
  'offered', 'placed',
  ...Array(2).fill('rejected_by_recruiter'),
]

function buildApplications(candidateIds: string[]) {
  return APP_STATUSES.map((status, i) => {
    const candIdx = i % candidateIds.length
    const jobIdx  = i % JOB_IDS.length
    const recIdx  = i % RECRUITER_IDS.length
    const hasMatch = i < 15
    const hasNotes = i < 10

    return {
      id:                    uuid(),
      agency_id:             AGENCY_ID,
      candidate_id:          candidateIds[candIdx],
      job_id:                JOB_IDS[jobIdx],
      status,
      status_changed_by:     RECRUITER_IDS[recIdx],
      status_changed_at:     daysAgo(rand(0, 30)),
      recruiter_notes:       hasNotes ? `Candidate has ${rand(2,8)} years relevant experience. ${pick(['Strong documentation.','Follow up scheduled for next week.','Pending document verification.','Client expressed interest.'])}` : null,
      ai_match_explanation:  hasMatch ? `This candidate aligns with key requirements: ${rand(70,95)}% skill match on required competencies. Notable strengths in clinical experience and certification currency.` : null,
      ai_suggested_strengths: hasMatch ? ['Relevant certifications current', 'Strong communication skills', 'International experience'] : [],
      ai_suggested_gaps:      hasMatch ? ['May need location adjustment', 'Salary expectations to be confirmed'] : [],
      is_ai_suggested:       i < 10,
      recruiter_confirmed:   true,
      client_feedback:       status === 'client_approved' ? 'Candidate profile meets requirements. Please proceed with offer.' : null,
      created_at:            daysAgo(rand(5, 60)),
    }
  })
}

// ── Documents ────────────────────────────────────────────────────────────────
function buildDocuments(candidateIds: string[]) {
  const docs = []
  // 10 CVs
  for (let i = 0; i < 10; i++) {
    docs.push({ id: uuid(), agency_id: AGENCY_ID, candidate_id: candidateIds[i], document_type: 'cv', file_url: `https://placeholder.prostaff.com/cv_${i}.pdf`, file_name: `CV_${i + 1}.pdf`, file_size: rand(200000, 800000), mime_type: 'application/pdf', uploaded_at: daysAgo(rand(1, 30)), expiry_date: null, verification_status: 'verified', verified_by: RECRUITER_IDS[0], verified_at: daysAgo(rand(0, 10)), notes: null })
  }
  // 5 passports (varying status)
  for (let i = 0; i < 5; i++) {
    const statuses: string[] = ['verified','verified','verified','unverified','verified']
    const expiries = [dateStrDaysFromNow(365), dateStrDaysFromNow(20), dateStrDaysFromNow(730), null, dateStrDaysFromNow(-30)]
    docs.push({ id: uuid(), agency_id: AGENCY_ID, candidate_id: candidateIds[10 + i], document_type: 'passport', file_url: `https://placeholder.prostaff.com/pp_${i}.pdf`, file_name: `Passport_${i + 1}.pdf`, file_size: rand(100000, 400000), mime_type: 'application/pdf', uploaded_at: daysAgo(rand(5, 60)), expiry_date: expiries[i], verification_status: statuses[i], verified_by: statuses[i] === 'verified' ? RECRUITER_IDS[1] : null, verified_at: statuses[i] === 'verified' ? daysAgo(rand(0, 15)) : null, notes: null })
  }
  // 3 certifications
  for (let i = 0; i < 3; i++) {
    const statuses: string[] = ['verified','unverified','verified']
    const expiries = [dateStrDaysFromNow(15), dateStrDaysFromNow(180), dateStrDaysFromNow(-10)]
    docs.push({ id: uuid(), agency_id: AGENCY_ID, candidate_id: candidateIds[15 + i], document_type: 'certification', file_url: `https://placeholder.prostaff.com/cert_${i}.pdf`, file_name: `Cert_${i + 1}.pdf`, file_size: rand(50000, 200000), mime_type: 'application/pdf', uploaded_at: daysAgo(rand(10, 90)), expiry_date: expiries[i], verification_status: statuses[i], verified_by: statuses[i] === 'verified' ? RECRUITER_IDS[0] : null, verified_at: statuses[i] === 'verified' ? daysAgo(2) : null, notes: null })
  }
  // 3 medical
  for (let i = 0; i < 3; i++) {
    const statuses: string[] = ['verified','verified','verified']
    const expiries = [dateStrDaysFromNow(200), dateStrDaysFromNow(-15), dateStrDaysFromNow(90)]
    docs.push({ id: uuid(), agency_id: AGENCY_ID, candidate_id: candidateIds[18 + i], document_type: 'medical', file_url: `https://placeholder.prostaff.com/med_${i}.pdf`, file_name: `Medical_${i + 1}.pdf`, file_size: rand(80000, 300000), mime_type: 'application/pdf', uploaded_at: daysAgo(rand(5, 45)), expiry_date: expiries[i], verification_status: statuses[i], verified_by: RECRUITER_IDS[2], verified_at: daysAgo(1), notes: null })
  }
  // 2 police clearances
  for (let i = 0; i < 2; i++) {
    docs.push({ id: uuid(), agency_id: AGENCY_ID, candidate_id: candidateIds[21 + i], document_type: 'police_clearance', file_url: `https://placeholder.prostaff.com/pc_${i}.pdf`, file_name: `PoliceClearance_${i + 1}.pdf`, file_size: rand(100000, 300000), mime_type: 'application/pdf', uploaded_at: daysAgo(rand(10, 60)), expiry_date: dateStrDaysFromNow(rand(100, 365)), verification_status: 'verified', verified_by: RECRUITER_IDS[0], verified_at: daysAgo(rand(1, 5)), notes: null })
  }
  // 2 education certificates
  for (let i = 0; i < 2; i++) {
    docs.push({ id: uuid(), agency_id: AGENCY_ID, candidate_id: candidateIds[23 + i], document_type: 'education_certificate', file_url: `https://placeholder.prostaff.com/edu_${i}.pdf`, file_name: `Degree_${i + 1}.pdf`, file_size: rand(100000, 400000), mime_type: 'application/pdf', uploaded_at: daysAgo(rand(10, 90)), expiry_date: null, verification_status: 'verified', verified_by: RECRUITER_IDS[1], verified_at: daysAgo(rand(1, 10)), notes: null })
  }
  return docs
}

// ── Follow-ups ────────────────────────────────────────────────────────────────
function buildFollowUps(candidateIds: string[]) {
  const fups = []
  const messages = [
    'Dear {name}, thank you for your application. We have reviewed your profile and would like to invite you for an initial phone screen. Please confirm your availability this week.',
    'Hi {name}, we hope you are well. We wanted to follow up on the documents we requested last week. Could you please confirm when you will be able to send them across?',
    'Dear {name}, great news — your profile has been shortlisted for the {role} position. The client would like to arrange an interview. Please confirm your availability.',
    'Hi {name}, just checking in regarding your application. Please let us know if you are still interested and available.',
    'Dear {name}, we have received your documents and they are under review. We will update you within 3-5 business days.',
  ]

  const outboundWA = [
    { channel: 'whatsapp', direction: 'outbound', status: 'sent',      ai_drafted: true,  recruiter_approved: true },
    { channel: 'whatsapp', direction: 'outbound', status: 'delivered', ai_drafted: true,  recruiter_approved: true },
    { channel: 'whatsapp', direction: 'outbound', status: 'delivered', ai_drafted: false, recruiter_approved: true },
    { channel: 'whatsapp', direction: 'outbound', status: 'read',      ai_drafted: true,  recruiter_approved: true },
    { channel: 'whatsapp', direction: 'outbound', status: 'read',      ai_drafted: false, recruiter_approved: true },
    { channel: 'whatsapp', direction: 'outbound', status: 'replied',   ai_drafted: false, recruiter_approved: true },
    { channel: 'whatsapp', direction: 'outbound', status: 'sent',      ai_drafted: false, recruiter_approved: true },
    { channel: 'whatsapp', direction: 'outbound', status: 'failed',    ai_drafted: false, recruiter_approved: true },
  ]
  const outboundEmail = [
    { channel: 'email', direction: 'outbound', status: 'sent',      ai_drafted: true,  recruiter_approved: true },
    { channel: 'email', direction: 'outbound', status: 'delivered', ai_drafted: false, recruiter_approved: true },
    { channel: 'email', direction: 'outbound', status: 'delivered', ai_drafted: true,  recruiter_approved: true },
    { channel: 'email', direction: 'outbound', status: 'read',      ai_drafted: false, recruiter_approved: true },
    { channel: 'email', direction: 'outbound', status: 'replied',   ai_drafted: false, recruiter_approved: true },
  ]
  const inbound = [
    { channel: 'whatsapp', direction: 'inbound', status: 'delivered', ai_drafted: false, recruiter_approved: true },
    { channel: 'whatsapp', direction: 'inbound', status: 'read',      ai_drafted: false, recruiter_approved: true },
    { channel: 'whatsapp', direction: 'inbound', status: 'delivered', ai_drafted: false, recruiter_approved: true },
    { channel: 'whatsapp', direction: 'inbound', status: 'read',      ai_drafted: false, recruiter_approved: true },
    { channel: 'email',    direction: 'inbound', status: 'delivered', ai_drafted: false, recruiter_approved: true },
    { channel: 'email',    direction: 'inbound', status: 'read',      ai_drafted: false, recruiter_approved: true },
    { channel: 'email',    direction: 'inbound', status: 'delivered', ai_drafted: false, recruiter_approved: true },
  ]

  const allDefs = [...outboundWA, ...outboundEmail, ...inbound]

  for (let i = 0; i < Math.min(allDefs.length, 20); i++) {
    const def = allDefs[i]
    const candId = candidateIds[i % candidateIds.length]
    const msg = messages[i % messages.length]
    const sentAt = def.status !== 'queued' ? daysAgo(rand(0, 14)) : null

    fups.push({
      id: uuid(),
      agency_id: AGENCY_ID,
      candidate_id: candId,
      application_id: null,
      channel: def.channel,
      direction: def.direction,
      template_id: null,
      message_body: msg,
      triggered_by: RECRUITER_IDS[i % RECRUITER_IDS.length],
      ai_drafted: def.ai_drafted,
      recruiter_approved: def.recruiter_approved,
      status: def.status,
      sent_at: sentAt,
      delivered_at: ['delivered','read','replied'].includes(def.status) ? daysAgo(rand(0, 10)) : null,
      read_at: ['read','replied'].includes(def.status) ? daysAgo(rand(0, 7)) : null,
      replied_at: def.status === 'replied' ? daysAgo(rand(0, 3)) : null,
      provider_message_id: null,
      error_message: def.status === 'failed' ? 'Delivery failed: recipient unreachable' : null,
      created_at: daysAgo(rand(0, 20)),
    })
  }

  return fups
}

// ── Interviews ────────────────────────────────────────────────────────────────
function buildInterviews(applicationIds: string[], candidateIds: string[]) {
  return [
    // 2 today
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[2], candidate_id: candidateIds[2], job_id: JOB_IDS[0], client_id: CLIENT_IDS[0], interview_type: 'video', scheduled_at: daysFromNow(0), duration_minutes: 60, timezone: 'Asia/Dubai', meeting_link: 'https://zoom.us/j/123456789', location: null, interviewers: [{ name: 'Dr. Faisal Al-Rashid', email: 'faisal@alrashidmed.com', role: 'Hiring Manager' }], status: 'scheduled', recruiter_notes: 'Candidate confirmed attendance. Send joining link 30 mins before.', interviewer_feedback: null, outcome: null, outcome_set_by: null, reminder_sent_24h: true, reminder_sent_1h: false },
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[3], candidate_id: candidateIds[3], job_id: JOB_IDS[1], client_id: CLIENT_IDS[0], interview_type: 'phone_screen', scheduled_at: daysFromNow(0), duration_minutes: 30, timezone: 'Asia/Dubai', meeting_link: null, location: null, interviewers: [{ name: 'Sarah Khan', email: 'sarah@prostaff.com', role: 'Recruiter' }], status: 'scheduled', recruiter_notes: 'Initial screening call.', interviewer_feedback: null, outcome: null, outcome_set_by: null, reminder_sent_24h: true, reminder_sent_1h: false },
    // 3 future
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[4], candidate_id: candidateIds[4], job_id: JOB_IDS[5], client_id: CLIENT_IDS[1], interview_type: 'in_person', scheduled_at: daysFromNow(3), duration_minutes: 90, timezone: 'Asia/Dubai', meeting_link: null, location: 'Gulf Construction HQ, Abu Dhabi', interviewers: [{ name: 'Eng. Omar Hassan', email: 'omar@gulfconstruction.com', role: 'Technical Lead' }], status: 'scheduled', recruiter_notes: 'Candidate to bring original certificates.', interviewer_feedback: null, outcome: null, outcome_set_by: null, reminder_sent_24h: false, reminder_sent_1h: false },
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[5], candidate_id: candidateIds[5], job_id: JOB_IDS[7], client_id: CLIENT_IDS[2], interview_type: 'video', scheduled_at: daysFromNow(5), duration_minutes: 60, timezone: 'Europe/London', meeting_link: 'https://meet.google.com/abc-defg-hij', location: null, interviewers: [{ name: 'David Chen', email: 'david@techbridge.co.uk', role: 'CTO' }], status: 'scheduled', recruiter_notes: 'Full-stack technical assessment to follow.', interviewer_feedback: null, outcome: null, outcome_set_by: null, reminder_sent_24h: false, reminder_sent_1h: false },
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[6], candidate_id: candidateIds[6], job_id: JOB_IDS[8], client_id: CLIENT_IDS[2], interview_type: 'video', scheduled_at: daysFromNow(7), duration_minutes: 45, timezone: 'Europe/London', meeting_link: 'https://zoom.us/j/987654321', location: null, interviewers: [{ name: 'David Chen', email: 'david@techbridge.co.uk', role: 'Engineering Manager' }], status: 'scheduled', recruiter_notes: null, interviewer_feedback: null, outcome: null, outcome_set_by: null, reminder_sent_24h: false, reminder_sent_1h: false },
    // 3 completed with outcomes
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[7], candidate_id: candidateIds[7], job_id: JOB_IDS[0], client_id: CLIENT_IDS[0], interview_type: 'video', scheduled_at: daysAgo(5), duration_minutes: 60, timezone: 'Asia/Riyadh', meeting_link: 'https://zoom.us/j/111222333', location: null, interviewers: [{ name: 'Dr. Faisal Al-Rashid', email: 'faisal@alrashidmed.com', role: 'Hiring Manager' }], status: 'completed', recruiter_notes: 'Strong clinical background. Client very positive.', interviewer_feedback: 'Candidate demonstrated excellent critical thinking and composure under pressure. Communication skills are above average.', outcome: 'advance', outcome_set_by: RECRUITER_IDS[0], reminder_sent_24h: true, reminder_sent_1h: true },
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[8], candidate_id: candidateIds[8], job_id: JOB_IDS[3], client_id: CLIENT_IDS[0], interview_type: 'phone_screen', scheduled_at: daysAgo(8), duration_minutes: 30, timezone: 'Asia/Riyadh', meeting_link: null, location: null, interviewers: [{ name: 'Ahmed Al-Rashid', email: 'ahmed@prostaff.com', role: 'Recruiter' }], status: 'completed', recruiter_notes: 'Good cultural fit. Salary expectations within range.', interviewer_feedback: 'Candidate was professional and well-prepared.', outcome: 'advance', outcome_set_by: RECRUITER_IDS[1], reminder_sent_24h: true, reminder_sent_1h: true },
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[9], candidate_id: candidateIds[9], job_id: JOB_IDS[6], client_id: CLIENT_IDS[1], interview_type: 'in_person', scheduled_at: daysAgo(12), duration_minutes: 90, timezone: 'Asia/Dubai', meeting_link: null, location: 'Gulf Construction HQ', interviewers: [{ name: 'Eng. Omar Hassan', email: 'omar@gulfconstruction.com', role: 'HSE Manager' }], status: 'completed', recruiter_notes: 'NEBOSH certificate needs updating.', interviewer_feedback: 'Generally positive but would prefer more Gulf-specific experience.', outcome: 'hold', outcome_set_by: RECRUITER_IDS[3], reminder_sent_24h: true, reminder_sent_1h: true },
    // 1 no_show
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[10], candidate_id: candidateIds[10], job_id: JOB_IDS[7], client_id: CLIENT_IDS[2], interview_type: 'video', scheduled_at: daysAgo(3), duration_minutes: 60, timezone: 'Europe/London', meeting_link: 'https://zoom.us/j/444555666', location: null, interviewers: [{ name: 'David Chen', email: 'david@techbridge.co.uk', role: 'CTO' }], status: 'no_show', recruiter_notes: 'Candidate did not join. Attempted contact — no response.', interviewer_feedback: null, outcome: null, outcome_set_by: null, reminder_sent_24h: true, reminder_sent_1h: true },
    // 1 cancelled
    { id: uuid(), agency_id: AGENCY_ID, application_id: applicationIds[11], candidate_id: candidateIds[11], job_id: JOB_IDS[2], client_id: CLIENT_IDS[0], interview_type: 'phone_screen', scheduled_at: daysAgo(2), duration_minutes: 30, timezone: 'Asia/Riyadh', meeting_link: null, location: null, interviewers: [{ name: 'Maria Santos', email: 'maria@prostaff.com', role: 'Recruiter' }], status: 'cancelled', recruiter_notes: 'Candidate withdrew — accepted another offer.', interviewer_feedback: null, outcome: null, outcome_set_by: null, reminder_sent_24h: false, reminder_sent_1h: false },
  ]
}

// ── Message templates ────────────────────────────────────────────────────────
const MESSAGE_TEMPLATES = [
  { id: TEMPLATE_IDS[0], agency_id: AGENCY_ID, name: 'Application Received (WhatsApp)', channel: 'whatsapp', purpose: 'acknowledgement', subject: null, body_template: 'Hi {{candidate_first_name}}, thank you for your application. We have received your CV and will review it within 3-5 business days. We will be in touch soon! 😊', is_active: true, created_by: RECRUITER_IDS[0] },
  { id: TEMPLATE_IDS[1], agency_id: AGENCY_ID, name: 'Application Received (Email)', channel: 'email', purpose: 'acknowledgement', subject: 'Your application has been received — ProStaff International', body_template: 'Dear {{candidate_name}},\n\nThank you for submitting your application to ProStaff International. We have received your CV and our team will review it carefully.\n\nYou can expect to hear from us within 3-5 business days.\n\nBest regards,\n{{recruiter_name}}\nProStaff International', is_active: true, created_by: RECRUITER_IDS[0] },
  { id: TEMPLATE_IDS[2], agency_id: AGENCY_ID, name: 'Document Request (WhatsApp)', channel: 'whatsapp', purpose: 'document_request', subject: null, body_template: 'Hi {{candidate_first_name}}, to proceed with your application we need the following documents: passport copy, latest CV, and relevant certificates. Please send them at your earliest convenience. Thank you!', is_active: true, created_by: RECRUITER_IDS[0] },
  { id: TEMPLATE_IDS[3], agency_id: AGENCY_ID, name: 'Interview Invitation (Email)', channel: 'email', purpose: 'interview_invite', subject: 'Interview Invitation — {{recruiter_name}}', body_template: 'Dear {{candidate_name}},\n\nGreat news! We would like to invite you to interview for the position you applied for. Please reply to confirm your availability for an online interview.\n\nWe look forward to speaking with you.\n\nBest regards,\n{{recruiter_name}}\nProStaff International', is_active: true, created_by: RECRUITER_IDS[0] },
  { id: TEMPLATE_IDS[4], agency_id: AGENCY_ID, name: 'Follow-up Nudge (WhatsApp)', channel: 'whatsapp', purpose: 'follow_up_nudge', subject: null, body_template: "Hi {{candidate_first_name}}, just following up on your application. We'd love to hear how you're getting on. Are you still available and interested? Let us know and we'll update you on next steps.", is_active: true, created_by: RECRUITER_IDS[0] },
]

// ── Audit log generator ──────────────────────────────────────────────────────
function buildAuditLog(candidateIds: string[], applicationIds: string[]) {
  const entries = []

  // candidate_created (50)
  for (let i = 0; i < 50; i++) {
    entries.push({ id: uuid(), agency_id: AGENCY_ID, actor_type: 'recruiter', actor_id: RECRUITER_IDS[i % 4], action: 'candidate_created', entity_type: 'candidate', entity_id: candidateIds[i], details: { source: 'manual_upload' }, created_at: daysAgo(rand(1, 60)) })
  }

  // cv_parsed (45)
  for (let i = 0; i < 45; i++) {
    entries.push({ id: uuid(), agency_id: AGENCY_ID, actor_type: 'ai', actor_id: 'openai', action: 'cv_parsed', entity_type: 'candidate', entity_id: candidateIds[i], details: { model: 'gpt-4o', parse_status: 'parsed' }, created_at: daysAgo(rand(0, 55)) })
  }

  // summary_generated (30)
  for (let i = 0; i < 30; i++) {
    entries.push({ id: uuid(), agency_id: AGENCY_ID, actor_type: 'ai', actor_id: 'openai', action: 'summary_generated', entity_type: 'candidate', entity_id: candidateIds[i], details: { model: 'gpt-4o-mini' }, created_at: daysAgo(rand(0, 50)) })
  }

  // status_changed (30)
  const transitions = [['applied','screening'],['screening','shortlisted'],['shortlisted','interview_scheduled'],['interview_scheduled','interviewed'],['interviewed','submitted_to_client'],['submitted_to_client','client_approved'],['client_approved','offered'],['offered','placed']]
  for (let i = 0; i < 30; i++) {
    const [from, to] = transitions[i % transitions.length]
    entries.push({ id: uuid(), agency_id: AGENCY_ID, actor_type: 'recruiter', actor_id: RECRUITER_IDS[i % 4], action: 'status_changed', entity_type: 'application', entity_id: applicationIds[i % applicationIds.length], details: { from, to }, created_at: daysAgo(rand(0, 45)) })
  }

  // document_uploaded (25)
  for (let i = 0; i < 25; i++) {
    entries.push({ id: uuid(), agency_id: AGENCY_ID, actor_type: 'recruiter', actor_id: RECRUITER_IDS[i % 4], action: 'document_uploaded', entity_type: 'document', entity_id: uuid(), details: { document_type: pick(['cv','passport','certification','medical']) }, created_at: daysAgo(rand(0, 60)) })
  }

  // interview_scheduled (10)
  for (let i = 0; i < 10; i++) {
    entries.push({ id: uuid(), agency_id: AGENCY_ID, actor_type: 'recruiter', actor_id: RECRUITER_IDS[i % 4], action: 'interview_scheduled', entity_type: 'interview', entity_id: uuid(), details: { interview_type: pick(['video','phone_screen','in_person']) }, created_at: daysAgo(rand(0, 30)) })
  }

  // message_queued (20)
  for (let i = 0; i < 20; i++) {
    entries.push({ id: uuid(), agency_id: AGENCY_ID, actor_type: 'recruiter', actor_id: RECRUITER_IDS[i % 4], action: 'message_queued', entity_type: 'follow_up', entity_id: uuid(), details: { channel: pick(['whatsapp','email']), ai_drafted: i < 8 }, created_at: daysAgo(rand(0, 20)) })
  }

  return entries
}

// ── Clear existing data ──────────────────────────────────────────────────────
async function clearData(existingAgencyId: string) {
  console.log('  Clearing existing data…')
  // Delete in FK dependency order (children first, then parents)
  const childTables = ['audit_log','interviews','follow_ups','documents','applications','message_templates','candidates','jobs','clients','recruiters']
  for (const table of childTables) {
    const { error } = await supabase.from(table).delete().eq('agency_id', existingAgencyId)
    if (error && !error.message.includes('does not exist')) console.warn(`  ⚠ clear ${table}: ${error.message}`)
  }
  await supabase.from('agencies').delete().eq('id', existingAgencyId)
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function seed() {
  console.log('🌱 ProStaff seed starting…')

  // 0. Resolve primary auth user — required to link the admin recruiter
  console.log('\n🔐 Looking up auth users…')
  const { data: { users: authUsers }, error: authErr } = await supabase.auth.admin.listUsers() as unknown as { data: { users: { id: string; email?: string }[] }; error: Error | null }
  if (authErr) {
    console.error('❌  Cannot list auth users:', authErr.message)
    console.error('    Ensure SUPABASE_SERVICE_ROLE_KEY is set correctly.')
    process.exit(1)
  }
  if (!authUsers?.length) {
    console.error('❌  No auth users found.')
    console.error('    Create a user first: Supabase Dashboard → Authentication → Users → Add User')
    process.exit(1)
  }
  const primaryUser = authUsers[0]
  console.log(`  Found ${authUsers.length} auth user(s):`)
  authUsers.forEach((u) => console.log(`    - ${u.email} (${u.id})`))
  console.log(`\n  Linking as admin: ${primaryUser.email} → Sarah Khan`)

  // Check if agency already seeded
  const { data: existingAgency } = await supabase.from('agencies').select('id').eq('slug', AGENCY.slug).single()
  if (existingAgency) {
    if (!FORCE) {
      console.log('\n⚡ Agency already exists. Run with --force to re-seed.')
      process.exit(0)
    }
    console.log('\n⚡ Force flag set — clearing and re-seeding…')
    await clearData(existingAgency.id)
  }

  // 1. Agency
  console.log('\n📌 Creating agency…')
  const [agency] = await upsert('agencies', { ...AGENCY }, 'slug')
  if (!agency) { console.error('Failed to create agency'); process.exit(1) }
  console.log(`  ✓ ${AGENCY.name}`)

  // 2. Recruiters — first one is linked to the actual logged-in user
  console.log('\n👥 Creating recruiters…')
  const RECRUITERS = buildRecruiters(primaryUser.id, primaryUser.email ?? 'sarah@prostaff.com')
  await insert('recruiters', RECRUITERS, 'recruiters')

  // 3. Clients
  console.log('\n🏢 Creating clients…')
  await insert('clients', CLIENTS, 'clients')

  // 4. Jobs
  console.log('\n💼 Creating jobs…')
  await insert('jobs', JOBS, 'jobs')

  // 5. Candidates
  console.log('\n👤 Creating 50 candidates…')
  const candidates = buildCandidates()
  await insert('candidates', candidates, 'candidates')

  // 6. Applications
  console.log('\n📋 Creating applications…')
  const apps = buildApplications(CANDIDATE_IDS)
  const appResults = await insert('applications', apps, 'applications')
  const applicationIds = appResults.map((r) => r.id)
  const filledAppIds = applicationIds.length > 0 ? applicationIds : apps.map((a) => a.id as string)

  // 7. Documents
  console.log('\n📄 Creating documents…')
  const docs = buildDocuments(CANDIDATE_IDS)
  await insert('documents', docs, 'documents')

  // 8. Follow-ups
  console.log('\n💬 Creating follow-ups…')
  const followUps = buildFollowUps(CANDIDATE_IDS)
  await insert('follow_ups', followUps, 'follow-ups')

  // 9. Interviews
  console.log('\n🗓  Creating interviews…')
  const interviews = buildInterviews(filledAppIds, CANDIDATE_IDS)
  await insert('interviews', interviews, 'interviews')

  // 10. Message templates
  console.log('\n📝 Creating message templates…')
  await insert('message_templates', MESSAGE_TEMPLATES, 'templates')

  // 11. Audit log
  console.log('\n🔍 Creating audit log entries…')
  const auditEntries = buildAuditLog(CANDIDATE_IDS, filledAppIds)
  const BATCH = 50
  let total = 0
  for (let i = 0; i < auditEntries.length; i += BATCH) {
    await insert('audit_log', auditEntries.slice(i, i + BATCH))
    total += auditEntries.slice(i, i + BATCH).length
  }
  console.log(`  ✓ ${total} audit log entries`)

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(52))
  console.log('✅  Seed complete!\n')
  console.log(`   Your login:      ${primaryUser.email}`)
  console.log(`   Linked as:       Sarah Khan (Admin)`)
  console.log(`   Agency:          ProStaff International\n`)
  console.log('   Data created:')
  console.log('     • 50 candidates  (20 healthcare, 15 construction, 15 IT)')
  console.log('     • 10 jobs across 3 clients')
  console.log('     • 30 applications in various pipeline stages')
  console.log('     • 25 documents (some expiring soon)')
  console.log('     • 20 messages (WhatsApp + email)')
  console.log('     • 10 interviews (2 today, 3 future, 3 completed)')
  console.log('     • 5 message templates')
  console.log(`     • ${total} audit log entries\n`)
  console.log(`   → Go to http://localhost:3000 and log in with ${primaryUser.email}`)
  console.log('─'.repeat(52))
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err)
  process.exit(1)
})
