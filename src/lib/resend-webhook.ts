import { createHmac, timingSafeEqual } from 'node:crypto';

/** Regras do aviso de entrega do Resend (2026-12-23). Arquivo puro:
 *  `scripts/test-email-delivery.mjs` roda direto no Node. */

export type EmailProblem = 'bounced' | 'delayed' | 'failed' | 'suppressed';

/** Só o que impede ou atrasa a entrega; o resto (enviado, aberto…) é ignorado. */
export function emailProblemFromEvent(type: unknown): EmailProblem | null {
  switch (type) {
    case 'email.bounced':
      return 'bounced';
    case 'email.delivery_delayed':
      return 'delayed';
    case 'email.failed':
      return 'failed';
    case 'email.suppressed':
      return 'suppressed';
    default:
      return null;
  }
}

const TOLERANCE_SECONDS = 5 * 60;

/** Confere a assinatura do Resend (padrão Svix): HMAC-SHA256 de
 *  `id.timestamp.corpo` com o segredo `whsec_…`. O corpo precisa ser o texto
 *  original, sem passar por JSON.parse. */
export function isValidResendSignature(input: {
  secret: string | undefined;
  id: string | null;
  timestamp: string | null;
  signature: string | null;
  body: string;
  nowMs: number;
}): boolean {
  const { secret, id, timestamp, signature, body, nowMs } = input;
  if (!secret || !id || !timestamp || !signature) return false;

  // Aviso antigo reaproveitado por alguém não vale.
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(nowMs / 1000 - seconds) > TOLERANCE_SECONDS) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  if (key.length === 0) return false;
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest();

  // Pode vir mais de uma assinatura (troca de segredo): "v1,abc v1,def".
  return signature.split(' ').some((part) => {
    const [version, value] = part.split(',');
    if (version !== 'v1' || !value) return false;
    const received = Buffer.from(value, 'base64');
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
}
