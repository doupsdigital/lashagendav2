-- Termômetro do teste grátis (2026-12-29): o que a profissional fez no app, por dia.
-- Uma linha por (estúdio, tipo, dia) — a primeira vez do dia. Tipos:
--   'visit'  = abriu o app
--   'cover'  = trocou a capa
--   'photo'  = trocou a foto de perfil
--   'catalog' = salvou o catálogo
-- Só o servidor (service role) lê e grava: RLS ligado e sem política.
-- Só acrescenta. Idempotente. Rodar em DEV antes do teste e em PROD antes do merge.
CREATE TABLE IF NOT EXISTS public.studio_activity (
  studio_id UUID NOT NULL REFERENCES public.studios(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  day DATE NOT NULL,
  first_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (studio_id, kind, day)
);
ALTER TABLE public.studio_activity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.studio_activity FROM anon, authenticated;
