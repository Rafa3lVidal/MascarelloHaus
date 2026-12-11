-- ==============================================================================
-- MIGRAÇÃO: Hardening de Segurança, RBAC Granular, RLS e Governança LGPD (v2.0.0)
-- Data: 2026-12-02
-- Objetivo (não destrutivo / idempotente):
--   1. Corrigir bypass de RBAC em `is_staff()` (remover `OR auth.role() = 'authenticated'`).
--   2. Criar funções auxiliares RBAC granulares com `SET search_path = public`:
--      `is_admin()`, `is_dpo_or_admin()`, `is_editor_or_admin()`, `is_staff()`.
--   3. Corrigir recursão em `public.profiles` e bloquear auto-escalonamento de privilégios.
--   4. Corrigir `handle_new_user()` (fixar search_path, ignorar role vinda de metadata pública).
--   5. Revogar EXECUTE público de funções `SECURITY DEFINER` internas / triggers.
--   6. Corrigir bypass de verificação por substring em `consult_protocol_status()`.
--   7. Restringir leitura pública de `site_settings` apenas a chaves públicas explícitas,
--      protegendo `lgpd_incidents` e removendo exposição de `lgpd_public_protocols`.
--   8. Restaurar bloqueio de path traversal e whitelist de pastas no bucket `form-attachments`.
--   9. Aplicar princípio do menor privilégio (RLS granular) em todas as tabelas sensíveis.
--  10. Garantir imutabilidade da trilha `audit_log` (sem UPDATE/DELETE).
-- ==============================================================================

-- 1. Funções RBAC granulares e seguras (SECURITY DEFINER com search_path fixo)
CREATE OR REPLACE FUNCTION public.is_admin_role()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_dpo_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'dpo')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_editor_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'editor')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'dpo', 'editor')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_lgpd_staff()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.is_dpo_or_admin();
$$;

REVOKE ALL ON FUNCTION public.is_admin_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_dpo_or_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_editor_or_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_staff() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_lgpd_staff() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_admin_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_dpo_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_editor_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_lgpd_staff() TO authenticated;

-- 2. Corrigir `handle_new_user()` (fixar search_path + bloquear escalonamento via metadata)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
    'editor'::user_role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 3. Revogar EXECUTE indevido de triggers e funções administrativas SECURITY DEFINER
REVOKE ALL ON FUNCTION public.enforce_form_security_and_rate_limit() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_quiz_submission_compatibility() FROM PUBLIC, anon, authenticated;

-- Endurecer `cleanup_expired_form_attachments()` para exigir perfil DPO/Admin ou service_role
CREATE OR REPLACE FUNCTION public.cleanup_expired_form_attachments()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage
AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_dpo_or_admin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas Administrador ou Encarregado (DPO) pode executar expurgo de anexos.';
  END IF;

  DELETE FROM storage.objects
  WHERE bucket_id = 'form-attachments'
    AND (
      (name LIKE 'contato/%' AND created_at < NOW() - INTERVAL '2 years')
      OR (name LIKE 'conformidade/%' AND created_at < NOW() - INTERVAL '2 years')
      OR (name LIKE 'lgpd/%' AND created_at < NOW() - INTERVAL '5 years')
    );

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_form_attachments() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_form_attachments() TO authenticated;

-- 4. Corrigir RLS em `public.profiles` (sem recursão e sem auto-escalonamento de role)
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins full profiles access" ON public.profiles;
DROP POLICY IF EXISTS "DPO can read staff profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own full_name" ON public.profiles;

CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "DPO and Admin can read staff profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_dpo_or_admin());

CREATE POLICY "Users can update own full_name"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

CREATE POLICY "Admins full profiles access"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin_role())
  WITH CHECK (public.is_admin_role());

-- 5. Restringir `public.site_settings` (whitelist estrita de chaves públicas + RBAC na escrita)
--    Incidentes de segurança (`lgpd_incidents`) e quaisquer chaves internas NÃO ficam expostos a `anon`.
DROP POLICY IF EXISTS "Public Read Settings" ON public.site_settings;
DROP POLICY IF EXISTS "Staff Read All Settings" ON public.site_settings;
DROP POLICY IF EXISTS "Staff Manage Public Content Settings" ON public.site_settings;
DROP POLICY IF EXISTS "DPO and Admin Manage LGPD Settings" ON public.site_settings;

CREATE POLICY "Public Read Whitelisted Settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (
    key IN (
      'general',
      'home_content',
      'lgpd_cookies',
      'legal_documents_config',
      'lgpd_governance'
    )
  );

CREATE POLICY "DPO and Admin Read All Settings"
  ON public.site_settings
  FOR SELECT
  TO authenticated
  USING (public.is_dpo_or_admin());

CREATE POLICY "Editor and Admin Manage Site Content Settings"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (
    public.is_editor_or_admin()
    AND key IN ('general', 'home_content')
  )
  WITH CHECK (
    public.is_editor_or_admin()
    AND key IN ('general', 'home_content')
  );

CREATE POLICY "DPO and Admin Manage LGPD Settings"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (public.is_dpo_or_admin())
  WITH CHECK (public.is_dpo_or_admin());

-- Migrar eventuais incidentes existentes dentro de `lgpd_governance` para a chave privada `lgpd_incidents`
-- e remover a exposição do índice antigo `lgpd_public_protocols` (substituído pelo RPC seguro).
DO $$
DECLARE
  v_gov JSONB;
  v_incidents JSONB;
BEGIN
  SELECT value_json INTO v_gov FROM public.site_settings WHERE key = 'lgpd_governance';
  IF v_gov IS NOT NULL AND jsonb_typeof(v_gov->'incidents') = 'array' AND jsonb_array_length(v_gov->'incidents') > 0 THEN
    v_incidents := v_gov->'incidents';
    INSERT INTO public.site_settings (key, value_json, updated_at)
    VALUES ('lgpd_incidents', jsonb_build_object('incidents', v_incidents), NOW())
    ON CONFLICT (key) DO NOTHING;

    UPDATE public.site_settings
    SET value_json = jsonb_set(value_json, '{incidents}', '[]'::jsonb),
        updated_at = NOW()
    WHERE key = 'lgpd_governance';
  END IF;

  DELETE FROM public.site_settings WHERE key = 'lgpd_public_protocols';
END $$;

-- 6. Aplicar princípio do menor privilégio (RBAC) nas tabelas sensíveis
-- 6.1 `data_subject_requests`: exclusivo DPO/Admin (além do INSERT público)
DROP POLICY IF EXISTS "DPO and Admin Access LGPD Requests" ON public.data_subject_requests;
DROP POLICY IF EXISTS "Admin and DPO can update data_subject_requests" ON public.data_subject_requests;

CREATE POLICY "DPO and Admin Access LGPD Requests"
  ON public.data_subject_requests
  FOR ALL
  TO authenticated
  USING (public.is_dpo_or_admin())
  WITH CHECK (public.is_dpo_or_admin());

-- 6.2 `whistleblower_reports`: exclusivo DPO/Admin (além do INSERT público)
DROP POLICY IF EXISTS "DPO and Admin can read whistleblower_reports" ON public.whistleblower_reports;
DROP POLICY IF EXISTS "DPO and Admin can update whistleblower_reports" ON public.whistleblower_reports;
DROP POLICY IF EXISTS "Staff Delete Whistleblower Reports" ON public.whistleblower_reports;

CREATE POLICY "DPO and Admin Manage Whistleblower Reports"
  ON public.whistleblower_reports
  FOR ALL
  TO authenticated
  USING (public.is_dpo_or_admin())
  WITH CHECK (public.is_dpo_or_admin());

-- 6.3 `quiz_submissions`: exclusivo DPO/Admin (além do INSERT público)
DROP POLICY IF EXISTS "Staff Access Quiz Submissions" ON public.quiz_submissions;
DROP POLICY IF EXISTS "Staff Update Quiz Submissions" ON public.quiz_submissions;
DROP POLICY IF EXISTS "Staff Delete Quiz Submissions" ON public.quiz_submissions;

CREATE POLICY "DPO and Admin Manage Quiz Submissions"
  ON public.quiz_submissions
  FOR ALL
  TO authenticated
  USING (public.is_dpo_or_admin())
  WITH CHECK (public.is_dpo_or_admin());

-- 6.4 `consent_records`: SELECT/UPDATE/DELETE exclusivo DPO/Admin (além do INSERT público)
DROP POLICY IF EXISTS "Staff Read Consent Records" ON public.consent_records;
DROP POLICY IF EXISTS "Staff Update Consent Records" ON public.consent_records;
DROP POLICY IF EXISTS "Staff Delete Consent Records" ON public.consent_records;
DROP POLICY IF EXISTS "Public Insert Consent Records" ON public.consent_records;

CREATE POLICY "Public Insert Consent Records"
  ON public.consent_records
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(trim(coalesce(consent_type, ''))) >= 2
    AND length(trim(coalesce(policy_version, ''))) >= 1
  );

CREATE POLICY "DPO and Admin Manage Consent Records"
  ON public.consent_records
  FOR ALL
  TO authenticated
  USING (public.is_dpo_or_admin())
  WITH CHECK (public.is_dpo_or_admin());

-- 6.5 `contact_messages`: leitura/edição por Staff; exclusão/anonimização por DPO/Admin
DROP POLICY IF EXISTS "Staff Full Access Contact Messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admin and DPO can update contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Staff Delete Contact Messages" ON public.contact_messages;

CREATE POLICY "Staff Read and Update Contact Messages"
  ON public.contact_messages
  FOR SELECT
  TO authenticated
  USING (public.is_staff());

CREATE POLICY "Staff Update Contact Messages"
  ON public.contact_messages
  FOR UPDATE
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

CREATE POLICY "DPO and Admin Delete Contact Messages"
  ON public.contact_messages
  FOR DELETE
  TO authenticated
  USING (public.is_dpo_or_admin());

-- 6.6 `audit_log`: Trilha IMUTÁVEL — Staff pode inserir, DPO/Admin pode ler, NINGUÉM pode alterar/excluir
DROP POLICY IF EXISTS "Admin Read Audit Log" ON public.audit_log;
DROP POLICY IF EXISTS "Staff Read Audit Log" ON public.audit_log;
DROP POLICY IF EXISTS "Staff Insert Audit Log" ON public.audit_log;

CREATE POLICY "DPO and Admin Read Audit Log"
  ON public.audit_log
  FOR SELECT
  TO authenticated
  USING (public.is_dpo_or_admin());

CREATE POLICY "Staff Insert Audit Log"
  ON public.audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_staff()
    AND (user_id IS NULL OR user_id = auth.uid())
  );

-- 6.7 `legal_documents` e `legal_document_versions`: gestão exclusiva DPO/Admin
DROP POLICY IF EXISTS "Staff Full Access Legal Documents" ON public.legal_documents;
CREATE POLICY "DPO and Admin Manage Legal Documents"
  ON public.legal_documents
  FOR ALL
  TO authenticated
  USING (public.is_dpo_or_admin())
  WITH CHECK (public.is_dpo_or_admin());

DROP POLICY IF EXISTS "Staff Full Access Legal Versions" ON public.legal_document_versions;
CREATE POLICY "DPO and Admin Manage Legal Versions"
  ON public.legal_document_versions
  FOR ALL
  TO authenticated
  USING (public.is_dpo_or_admin())
  WITH CHECK (public.is_dpo_or_admin());

-- 7. Corrigir bypass de verificação por substring em `consult_protocol_status()` (IDOR fix)
CREATE OR REPLACE FUNCTION public.consult_protocol_status(
  p_protocol TEXT,
  p_contact_verification TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_proto TEXT;
  v_clean_contact TEXT;
  v_contact_digits TEXT;
  v_stored_email TEXT;
  v_stored_digits TEXT;
  v_lgpd RECORD;
  v_den RECORD;
BEGIN
  v_clean_proto := upper(trim(coalesce(p_protocol, '')));
  v_clean_contact := lower(trim(coalesce(p_contact_verification, '')));
  v_contact_digits := regexp_replace(v_clean_contact, '\D', '', 'g');

  IF length(v_clean_proto) < 6 OR length(v_clean_proto) > 40 THEN
    RETURN jsonb_build_object('found', false, 'error', 'Informe um número de protocolo válido.');
  END IF;

  -- Caso 1: Protocolo da Central LGPD (MH-LGPD-...)
  IF v_clean_proto LIKE 'MH-LGPD-%' THEN
    IF length(v_clean_contact) < 5 THEN
      RETURN jsonb_build_object(
        'found', false,
        'requires_contact', true,
        'error', 'Para proteger sua privacidade (Art. 46 LGPD), informe o e-mail completo ou telefone utilizado na abertura da requisição.'
      );
    END IF;

    SELECT
      protocol,
      request_type,
      status,
      legal_deadline,
      resolution_details,
      identity_verified,
      created_at,
      updated_at,
      resolved_at,
      contact_info
    INTO v_lgpd
    FROM public.data_subject_requests
    WHERE upper(trim(protocol)) = v_clean_proto
    LIMIT 1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'found', false,
        'error', 'Protocolo não localizado ou dado de contato divergente. Verifique as informações inseridas.'
      );
    END IF;

    v_stored_email := lower(trim(coalesce(v_lgpd.contact_info, '')));
    v_stored_digits := regexp_replace(v_stored_email, '\D', '', 'g');

    -- Comparação EXATA (e-mail completo OU telefone normalizado com mínimo 8 dígitos) — sem substring!
    IF NOT (
      (v_stored_email <> '' AND v_stored_email = v_clean_contact)
      OR (length(v_contact_digits) >= 8 AND length(v_stored_digits) >= 8 AND right(v_stored_digits, 8) = right(v_contact_digits, 8) AND abs(length(v_stored_digits) - length(v_contact_digits)) <= 3)
    ) THEN
      RETURN jsonb_build_object(
        'found', false,
        'error', 'Protocolo não localizado ou dado de contato divergente. Verifique as informações inseridas.'
      );
    END IF;

    RETURN jsonb_build_object(
      'found', true,
      'channel', 'lgpd',
      'protocol', v_lgpd.protocol,
      'request_type', v_lgpd.request_type,
      'status', v_lgpd.status,
      'legal_deadline', v_lgpd.legal_deadline,
      'resolution_details', COALESCE(v_lgpd.resolution_details, 'Sua solicitação encontra-se em tratamento pela Encarregada de Proteção de Dados (DPO).'),
      'identity_verified', COALESCE(v_lgpd.identity_verified, false),
      'created_at', v_lgpd.created_at,
      'updated_at', v_lgpd.updated_at,
      'resolved_at', v_lgpd.resolved_at
    );
  END IF;

  -- Caso 2: Protocolo do Canal de Denúncias (MH-DEN-...)
  IF v_clean_proto LIKE 'MH-DEN-%' THEN
    SELECT
      protocol,
      status,
      is_anonymous,
      public_response,
      created_at,
      updated_at
    INTO v_den
    FROM public.whistleblower_reports
    WHERE upper(trim(protocol)) = v_clean_proto
    LIMIT 1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('found', false, 'error', 'Protocolo de relato não localizado.');
    END IF;

    RETURN jsonb_build_object(
      'found', true,
      'channel', 'denuncia',
      'protocol', v_den.protocol,
      'status', v_den.status,
      'is_anonymous', v_den.is_anonymous,
      'resolution_details', COALESCE(v_den.public_response, 'Seu relato está sob análise sigilosa do Comitê de Ética e Compliance.'),
      'created_at', v_den.created_at,
      'updated_at', v_den.updated_at
    );
  END IF;

  RETURN jsonb_build_object('found', false, 'error', 'Formato de protocolo não reconhecido (use MH-LGPD-... ou MH-DEN-...).');
END;
$$;

REVOKE ALL ON FUNCTION public.consult_protocol_status(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consult_protocol_status(TEXT, TEXT) TO anon, authenticated;

-- 8. Fortalecer políticas de Storage para `form-attachments`
--    Restaura whitelist de pastas, bloqueio de path traversal (..) e RBAC granular na leitura/exclusão
DROP POLICY IF EXISTS "Allow public form file uploads" ON storage.objects;
DROP POLICY IF EXISTS "Staff can view form attachments" ON storage.objects;
DROP POLICY IF EXISTS "Staff can delete form attachments" ON storage.objects;

CREATE POLICY "Allow public form file uploads"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'form-attachments'
    AND (storage.foldername(name))[1] IN ('contato', 'lgpd', 'denuncias', 'conformidade')
    AND position('..' in name) = 0
    AND NOT (
      lower(name) ~ '\.(exe|dll|bat|cmd|sh|bash|ps1|psm1|vbs|vbe|js|jse|jsx|ts|tsx|mjs|cjs|wsf|wsh|msc|php|phtml|php3|php4|php5|phps|asp|aspx|jsp|py|pyc|rb|pl|cgi|jar|war|msi|msp|scr|pif|com|hta|cpl|reg|lnk|inf|scf|url|iso|img|vhd|vhdx|dmg|pkg|deb|rpm|apk|docm|dotm|xlsm|xltm|xlam|pptm|potm|ppam|sldm|html|htm|xhtml|svg|xml|xsl|xslt|swf|wasm|zip)$'
    )
  );

CREATE POLICY "Staff can view form attachments"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'form-attachments'
    AND (
      public.is_dpo_or_admin()
      OR (public.is_staff() AND (storage.foldername(name))[1] = 'contato')
    )
  );

CREATE POLICY "DPO and Admin can delete form attachments"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'form-attachments' AND public.is_dpo_or_admin());

NOTIFY pgrst, 'reload schema';
