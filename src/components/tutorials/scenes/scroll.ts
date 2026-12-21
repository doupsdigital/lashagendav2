/** Rola `container` (suave) até o elemento do seletor ficar `offset` px
 *  (de design) abaixo do topo dele. As medidas da tela vêm encolhidas pelo
 *  `scale` do celular; a conta desfaz isso. Seletor sumido avisa no console
 *  (o roteiro precisa de ajuste — PLAYBOOK_IA.md, seção 4). */
export function scrollToChild(container: HTMLElement | null, selector: string, offset: number) {
  const target = container?.querySelector<HTMLElement>(selector);
  if (!container || !target) {
    console.warn(`[tutorial] não achei onde rolar: ${selector} — o roteiro precisa de ajuste.`);
    return;
  }
  const box = container.getBoundingClientRect();
  const scale = box.height / container.offsetHeight || 1;
  const delta = (target.getBoundingClientRect().top - box.top) / scale;
  container.scrollTo({ top: container.scrollTop + delta - offset, behavior: 'smooth' });
}
