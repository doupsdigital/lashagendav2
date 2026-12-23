-- Lembretes do teste grátis (2026-12-23): qual foi o último enviado (0 = nenhum,
-- 1 = dia 2, 2 = dia 5, 3 = último dia). Só acrescenta. Idempotente.
-- Rodar em DEV antes do teste e em PROD antes do merge.
ALTER TABLE public.studios ADD COLUMN IF NOT EXISTS trial_reminder_sent SMALLINT NOT NULL DEFAULT 0;
