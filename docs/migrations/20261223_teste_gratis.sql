-- Teste grátis de 7 dias (2026-12-23). plan_status 'trial' usa paid_until como
-- fim do teste. Só acrescenta: nenhum estúdio existente muda. Idempotente.
-- Rodar em DEV antes do teste local e em PROD antes do merge.

ALTER TABLE public.studios DROP CONSTRAINT IF EXISTS studios_plan_status_check;
ALTER TABLE public.studios ADD CONSTRAINT studios_plan_status_check
  CHECK (plan_status IN ('preview', 'trial', 'active', 'suspended', 'canceled'));

-- Quando o teste começou. Continua preenchido depois que ela paga.
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMPTZ;
-- WhatsApp usado no teste: um teste por número, mesmo com dois toques juntos.
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS trial_phone TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS studios_trial_phone_key
  ON public.studios(trial_phone) WHERE trial_phone IS NOT NULL;
