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

/** Problemas que bloqueiam o endereço (2026-12-31). Atraso não: o provedor
 *  ainda pode entregar, e se virar recusa chega outro aviso. */
export function blocksEmail(problem: EmailProblem): boolean {
  return problem !== 'delayed';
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

/** Motivo do problema em português simples (2026-12-29). O Resend manda no
 *  aviso o tipo da recusa (`data.bounce`) e a resposta do servidor de quem
 *  recebe (ex.: Gmail "550 5.1.1 ... does not exist"); sem isso não dá para
 *  saber se foi e-mail digitado errado, caixa cheia ou bloqueio. */
export function emailProblemReason(data: unknown, problem?: EmailProblem): string | null {
  const found = reasonFromData(data);
  // "Bloqueado" (2026-12-30): o Resend não manda a resposta do provedor — o
  // endereço já foi recusado antes e entrou na lista de bloqueio dele.
  if (!found && problem === 'suppressed') return 'endereço bloqueado pelo Resend (já tinha sido recusado antes)';
  return found;
}

function reasonFromData(data: unknown): string | null {
  const d = (data ?? {}) as Record<string, unknown>;
  const bounce = (d.bounce ?? {}) as Record<string, unknown>;
  const failed = (d.failed ?? {}) as Record<string, unknown>;
  const raw = [bounce.message, failed.reason, d.reason]
    .find((v) => typeof v === 'string' && v.trim()) as string | undefined;
  const text = `${String(bounce.type ?? '')} ${String(bounce.subType ?? '')} ${raw ?? ''}`.toLowerCase();
  if (!text.trim()) return null;

  if (/5\.1\.1|does ?n.?t exist|no such user|user unknown|nosuchuser|noemail|address not found|invalid recipient|recipient address rejected/.test(text))
    return 'endereço não existe (provável erro de digitação no e-mail)';
  if (/mailboxfull|5\.2\.2|over ?quota|quota exceeded|mailbox (is )?full|inbox (is )?full|insufficient storage/.test(text))
    return 'caixa de entrada cheia';
  if (/5\.2\.1|disabled|inactive|deactivated|account.*suspended/.test(text))
    return 'conta de e-mail desativada';
  if (/suppress/.test(text))
    return 'endereço bloqueado pelo Resend (já tinha sido recusado antes)';
  if (/4\.7\.28|5\.7\.\d|spam|unsolicited|blocked|block list|blacklist|policy|rejected/.test(text))
    return 'o provedor de e-mail bloqueou ou segurou como suspeito';
  const snippet = (raw ?? '').replace(/\s+/g, ' ').trim();
  return snippet ? `resposta do provedor: ${snippet.slice(0, 160)}` : null;
}
