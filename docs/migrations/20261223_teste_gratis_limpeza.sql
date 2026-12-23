-- Limpeza dos testes grátis terminados (2026-12-23): dia em que o estúdio de um
-- teste não assinado será apagado. Preenchido quando o aviso por e-mail sai;
-- vazio = ainda não avisada, e sem aviso nada é apagado. Idempotente.
-- Rodar em DEV antes do teste e em PROD antes do merge.
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS trial_delete_at TIMESTAMPTZ;
