'use client';

import React, { useState } from 'react';

/** Chave Pix com botão "Copiar" (sinal contra falta, parte 2 D). O visual
 *  vem de quem usa (classes do tema do catálogo ou da página do agendamento). */
export const PixKeyCopy: React.FC<{ pixKey: string; className?: string; buttonClassName?: string }> = ({ pixKey, className, buttonClassName }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
    } catch {
      // Navegador sem acesso à área de transferência: seleciona o texto para
      // ela copiar à mão.
      const el = document.getElementById('pix-key-text');
      if (el) window.getSelection()?.selectAllChildren(el);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <div className={className}>
      <code id="pix-key-text">{pixKey}</code>
      <button type="button" onClick={copy} className={buttonClassName}>
        {copied ? 'Copiada!' : 'Copiar chave'}
      </button>
    </div>
  );
};
