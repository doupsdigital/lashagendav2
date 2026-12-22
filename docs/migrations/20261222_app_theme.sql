-- Tema do app da profissional (Luxury, etapa 3 — 2026-12-22). Escolhido em
-- Configurações → "Aparência do app", separado do tema do catálogo
-- (theme_variant). Padrão 'rose' = como o app sempre foi. Idempotente.

ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS app_theme TEXT NOT NULL DEFAULT 'rose';
DO $$ BEGIN
  ALTER TABLE public.studios ADD CONSTRAINT studios_app_theme_check
    CHECK (app_theme IN ('rose', 'luxury'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
