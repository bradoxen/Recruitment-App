-- ============================================================
-- MIGRATION 002: Fix missing RLS policies
-- Run this in Supabase SQL Editor AFTER migration_001
-- ============================================================

-- 1. Agencies: allow authenticated users to read their own agency
CREATE POLICY "agency members can read own agency" ON agencies
  FOR SELECT USING (
    id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

-- 2. Agencies: allow admins to update their own agency
CREATE POLICY "admins can update own agency" ON agencies
  FOR UPDATE USING (
    id IN (
      SELECT agency_id FROM recruiters
      WHERE auth_user_id = auth.uid() AND role = 'admin'
    )
  );

-- 3. Recruiters: allow update (for auto-linking auth_user_id and settings changes)
CREATE POLICY "recruiters can update own record" ON recruiters
  FOR UPDATE USING (
    auth.uid() = auth_user_id OR
    email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

-- 4. Recruiters: allow admins to insert new recruiters in their agency
CREATE POLICY "admins can insert recruiters" ON recruiters
  FOR INSERT WITH CHECK (
    agency_id IN (
      SELECT agency_id FROM recruiters
      WHERE auth_user_id = auth.uid() AND role = 'admin'
    )
  );

-- 5. Consents: agency-scoped access
CREATE POLICY "agency isolation" ON consents
  FOR ALL USING (
    candidate_id IN (
      SELECT id FROM candidates WHERE agency_id IN (
        SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
      )
    )
  );

-- 6. Candidates: rebuild policy with explicit WITH CHECK for inserts
DROP POLICY IF EXISTS "agency isolation" ON candidates;
CREATE POLICY "agency isolation" ON candidates
  FOR ALL
  USING (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  )
  WITH CHECK (
    agency_id IN (
      SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()
    )
  );

-- 7. Jobs
DROP POLICY IF EXISTS "agency isolation" ON jobs;
CREATE POLICY "agency isolation" ON jobs
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));

-- 8. Clients
DROP POLICY IF EXISTS "agency isolation" ON clients;
CREATE POLICY "agency isolation" ON clients
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));

-- 9. Applications
DROP POLICY IF EXISTS "agency isolation" ON applications;
CREATE POLICY "agency isolation" ON applications
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));

-- 10. Documents
DROP POLICY IF EXISTS "agency isolation" ON documents;
CREATE POLICY "agency isolation" ON documents
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));

-- 11. Follow-ups
DROP POLICY IF EXISTS "agency isolation" ON follow_ups;
CREATE POLICY "agency isolation" ON follow_ups
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));

-- 12. Interviews
DROP POLICY IF EXISTS "agency isolation" ON interviews;
CREATE POLICY "agency isolation" ON interviews
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));

-- 13. Audit log
DROP POLICY IF EXISTS "agency isolation" ON audit_log;
CREATE POLICY "agency isolation" ON audit_log
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));

-- 14. Message templates
DROP POLICY IF EXISTS "agency isolation" ON message_templates;
CREATE POLICY "agency isolation" ON message_templates
  FOR ALL
  USING (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()))
  WITH CHECK (agency_id IN (SELECT agency_id FROM recruiters WHERE auth_user_id = auth.uid()));
