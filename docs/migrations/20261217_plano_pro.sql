-- Parte 2 (P1, 2026-12-17) — Plano Pro (docs/plano/PARTE2_PLANO_PRO.md).
-- O Pro tem data própria, separada do acesso básico (`paid_until`): um evento
-- do produto básico nunca "rebaixa" quem tem Pro. Idempotente.

ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS pro_until TIMESTAMPTZ;            -- Pro vale até (+ folga de 3 dias)
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS manual_pro BOOLEAN NOT NULL DEFAULT false; -- Pro liberado à mão pelo admin
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS pro_subscription_ref TEXT;        -- assinatura Pro na Cakto
