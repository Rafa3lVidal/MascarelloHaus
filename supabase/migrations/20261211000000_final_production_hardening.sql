-- ==============================================================================
-- MIGRAÇÃO: Final Production Hardening — Anti-Abuso, Índices e Segurança de Funções
-- Data: 2026-12-11
-- Objetivo (100% não destrutivo e idempotente):
--   1. Reforçar `enforce_form_security_and_rate_limit()` com limite de tamanho de
--      payload (30 KB) e janela anti-duplicidade rápida (8s por ip_hash).
--   2. Garantir `SET search_path = public` em `handle_updated_at()` (se existir).
--   3. Revogar EXECUTE indevido de funções trigger/internas.
--   4. Criar índices de performance para listagens públicas e painel administrativo.
--
-- ROLLBACK SEGURO:
--   - Os índices podem ser removidos com DROP INDEX IF EXISTS <nome>;
--   - A função `enforce_form_security_and_rate_limit()` pode ser restaurada a partir
--     da migração anterior `20261028000000_production_security_hardening.sql`.
-- ==============================================================================

-- 1. Reforço do firewall server-side de formulários (tamanho de payload + anti-burst)
CREATE OR REPLACE FUNCTION public.enforce_form_security_and_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count INTEGER;
  burst_count INTEGER;
  row_payload TEXT;
BEGIN
  -- 1.1 Rejeitar honeypot preenchido
  IF NEW.security_meta IS NOT NULL AND COALESCE(NEW.security_meta->>'honeypot', '') <> '' THEN
    RAISE EXCEPTION 'Submissão bloqueada pelo filtro de segurança anti-spam.';
  END IF;

  -- 1.2 Rejeitar automação detectada
  IF NEW.security_meta IS NOT NULL AND COALESCE(NEW.security_meta->>'bot_detected', 'false') = 'true' THEN
    RAISE EXCEPTION 'Submissão automatizada não autorizada.';
  END IF;

  -- 1.3 Inspecionar tamanho e conteúdo do payload contra XSS / injeção
  row_payload := row_to_json(NEW)::text;
  IF length(row_payload) > 32768 THEN
    RAISE EXCEPTION 'Conteúdo excede o tamanho máximo permitido.';
  END IF;

  IF lower(row_payload) ~ '(<script|javascript:|vbscript:|data:text/html|onerror\s*=|onload\s*=|onclick\s*=|<\?php)' THEN
    RAISE EXCEPTION 'Conteúdo bloqueado pelo filtro de segurança contra injeção de código.';
  END IF;

  -- 1.4 Rate limit por ip_hash (máx. 8 envios em 10 min e proteção anti-burst de 5s)
  IF NEW.ip_hash IS NOT NULL AND length(NEW.ip_hash) > 8 THEN
    EXECUTE format(
      'SELECT count(*) FROM public.%I WHERE ip_hash = $1 AND created_at > NOW() - INTERVAL ''5 seconds''',
      TG_TABLE_NAME
    ) INTO burst_count USING NEW.ip_hash;

    IF burst_count >= 1 THEN
      RAISE EXCEPTION 'Aguarde alguns instantes antes de enviar novamente.';
    END IF;

    EXECUTE format(
      'SELECT count(*) FROM public.%I WHERE ip_hash = $1 AND created_at > NOW() - INTERVAL ''10 minutes''',
      TG_TABLE_NAME
    ) INTO recent_count USING NEW.ip_hash;

    IF recent_count >= 8 THEN
      RAISE EXCEPTION 'Limite de envios excedido. Por favor, aguarde alguns minutos antes de tentar novamente.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_form_security_and_rate_limit() FROM PUBLIC, anon, authenticated;

-- 2. Garantir search_path fixo em funções utilitárias de timestamp (se existirem)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'handle_updated_at'
  ) THEN
    ALTER FUNCTION public.handle_updated_at() SET search_path = public;
    REVOKE ALL ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

-- 3. Índices de performance (não bloqueantes em tabelas pequenas/médias, idempotentes)
CREATE INDEX IF NOT EXISTS idx_posts_status_published_at
  ON public.posts (status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_posts_slug
  ON public.posts (slug);

CREATE INDEX IF NOT EXISTS idx_consent_records_created_at
  ON public.consent_records (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_data_subject_requests_status_deadline
  ON public.data_subject_requests (status, legal_deadline);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON public.contact_messages (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_whistleblower_reports_created_at
  ON public.whistleblower_reports (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at
  ON public.audit_log (created_at DESC);

NOTIFY pgrst, 'reload schema';
