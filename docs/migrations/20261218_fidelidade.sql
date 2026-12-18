-- Parte 2 (H, 2026-12-18) — Cartão fidelidade (docs/plano/PARTE2_PLANO_PRO.md,
-- seção 13). Recurso do Pro, desligado por padrão. O app conta sozinho os
-- atendimentos concluídos com algum dos serviços marcados, a partir do dia em
-- que ela ligou o cartão. Idempotente.

-- Configuração do estúdio.
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS loyalty_enabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS loyalty_goal INTEGER NOT NULL DEFAULT 10;
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS loyalty_reward TEXT;
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS loyalty_service_ids UUID[] NOT NULL DEFAULT '{}';
-- Quando ligou pela primeira vez: só contam atendimentos a partir daqui.
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS loyalty_started_at TIMESTAMPTZ;
DO $$ BEGIN
  ALTER TABLE public.studios ADD CONSTRAINT studios_loyalty_goal_check
    CHECK (loyalty_goal BETWEEN 3 AND 30);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Em cada cliente: quantos selos já foram trocados por prêmio ("Prêmio usado").
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS loyalty_used INTEGER NOT NULL DEFAULT 0;
DO $$ BEGIN
  ALTER TABLE public.clients ADD CONSTRAINT clients_loyalty_used_check
    CHECK (loyalty_used >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
