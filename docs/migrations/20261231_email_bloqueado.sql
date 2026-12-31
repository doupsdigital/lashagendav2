-- E-mails bloqueados (2026-12-31): endereço que o Resend recusou uma vez
-- (não existe, caixa cheia, bloqueio…) não recebe mais nada do LashAgenda.
-- Antes, os lembretes do teste tentavam de novo e cada tentativa virava um
-- aviso no Telegram. O webhook do Resend grava aqui; o envio confere antes.
-- Só o servidor (service role) lê e grava: RLS ligado e sem política.
-- Só acrescenta. Idempotente. Rodar em DEV antes do teste e em PROD antes do merge.
CREATE TABLE IF NOT EXISTS public.email_blocklist (
  email TEXT PRIMARY KEY,            -- sempre em minúsculas
  problem TEXT NOT NULL,             -- bounced | failed | suppressed
  reason TEXT,                       -- motivo em português (emailProblemReason)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.email_blocklist ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_blocklist FROM anon, authenticated;
