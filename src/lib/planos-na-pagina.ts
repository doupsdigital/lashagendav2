/** Qual oferta aparece nas landings de Lash (`/lash`, `/lashc` e `/`) —
 *  chave única para os testes de plano da campanha (pedido da dona,
 *  2026-12-22). Trocar aqui muda a área de planos, a frase de preço do
 *  gerador e as dúvidas.
 *
 *  - `dois-planos`:  Mensal (cores simples) + Anual em destaque (rosa forte).
 *  - `plano-mensal`: só o Mensal, vestido com as cores de destaque do Anual.
 *  - `plano-anual`:  só o Anual, com as cores de hoje.
 *
 *  Os componentes ficam em `components/self-serve-v2/planos/`. */
export type PlanosNaPagina = 'dois-planos' | 'plano-mensal' | 'plano-anual';

export const PLANOS_NA_PAGINA: PlanosNaPagina = 'plano-mensal';
