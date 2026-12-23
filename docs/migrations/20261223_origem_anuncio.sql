-- Origem do anúncio (2026-12-23): de qual campanha/conjunto/anúncio veio cada
-- prévia, e se ela virou teste e assinatura. A origem do estúdio volta para a
-- Cakto no link de assinar; o registro fica quando o estúdio é apagado e não
-- tem dado da lead. Idempotente.
-- Rodar em DEV antes do teste e em PROD antes do merge.
ALTER TABLE public.preview_log ADD COLUMN IF NOT EXISTS origin   JSONB;
ALTER TABLE public.preview_log ADD COLUMN IF NOT EXISTS trial_at TIMESTAMPTZ;
ALTER TABLE public.preview_log ADD COLUMN IF NOT EXISTS paid_at  TIMESTAMPTZ;

ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS ad_origin      JSONB;
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS preview_log_id BIGINT;
