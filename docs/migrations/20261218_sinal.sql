-- Parte 2 (D, 2026-12-18) — Sinal contra falta (docs/plano/PARTE2_PLANO_PRO.md,
-- seção 4). Recurso do Pro, desligado por padrão. O app não confere o Pix: a
-- profissional confirma ("Sinal recebido"). Idempotente.

-- Configuração do estúdio.
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS deposit_enabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS deposit_amount NUMERIC(10,2);
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS deposit_pix_key TEXT;
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS deposit_deadline_hours INTEGER NOT NULL DEFAULT 2;
DO $$ BEGIN
  ALTER TABLE public.studios ADD CONSTRAINT studios_deposit_amount_check
    CHECK (deposit_amount IS NULL OR deposit_amount > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.studios ADD CONSTRAINT studios_deposit_deadline_hours_check
    CHECK (deposit_deadline_hours BETWEEN 1 AND 72);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Em cada agendamento: o sinal pedido (NULL = sem sinal) e quando ela confirmou.
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS deposit_amount NUMERIC(10,2);
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS deposit_paid_at TIMESTAMPTZ;
DO $$ BEGIN
  ALTER TABLE public.appointments ADD CONSTRAINT appointments_deposit_amount_check
    CHECK (deposit_amount IS NULL OR deposit_amount > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
