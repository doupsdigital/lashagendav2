import React from 'react';
import { Share2 } from 'lucide-react';

/** Cartão "Compartilhe seu Catálogo" do Início (saiu da página em 2026-12-21,
 *  sem mudar nada, para o tutorial "Divulgar o seu link" usar o mesmo
 *  cartão). `children` é o botão (`ShareLinkButton` no app). */
export function ShareCatalogCard({ schedulingLive, children }: { schedulingLive: boolean; children: React.ReactNode }) {
  return (
    <div data-share-card className="rounded-2xl p-6 bg-gradient-to-br from-rose-200 to-rose-100 border border-rose-200/60 relative overflow-hidden text-center">
      <Share2 className="absolute -top-3 -right-3 w-24 h-24 text-rose-300/50 rotate-12 pointer-events-none select-none" strokeWidth={1.25} />
      <div className="relative z-10">
        <h2 className="font-serif-pro font-bold text-xl text-rose-800 mb-1.5">Compartilhe seu Catálogo</h2>
        <p className="text-[15px] text-rose-800/70 mb-4 max-w-xs mx-auto">
          {schedulingLive
            ? 'Envie esse link pra suas clientes verem seus serviços e preços, e agendarem sozinhas.'
            : 'Coloque esse link na Bio do seu Instagram ou compartilhe pelo WhatsApp pra suas clientes verem seus serviços e preços.'}
        </p>
        {children}
      </div>
    </div>
  );
}
