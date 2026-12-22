'use client';

import React from 'react';

/** Link do catálogo dela, clicável (2026-12-22, pedido da dona): abre a
 *  prévia na janela do celular, por cima da página, em vez de levar ao
 *  endereço de verdade — ela testa sem sair de perto do botão de pagar. */
export const PreviewLinkPill: React.FC<{ displayUrl: string; onOpen: () => void }> = ({ displayUrl, onOpen }) => (
  <button type="button" className="lp-ss-link-open" onClick={onOpen}>
    <span className="lp-ss-link-open-url">
      <span className="lp-ss-link-dot" aria-hidden="true" />
      {displayUrl}
    </span>
    <span className="lp-ss-link-open-cta">
      Ver meu catálogo <span aria-hidden="true">→</span>
    </span>
  </button>
);
