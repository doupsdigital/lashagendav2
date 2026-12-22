'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FakeBookingModal } from '@/components/catalog/modals/FakeBookingModal';
import type { ProcedureItem } from '@/types/catalog';
import { trackFunnel } from './funnel';
import { getLandingTheme } from './LandingThemeToggle';

/** Agendamento de exemplo aberto pelo carrossel de técnicas (2026-12-21,
 *  pedido da dona): a profissional toca numa técnica e agenda como se fosse
 *  a cliente, na MESMA tela do catálogo (`FakeBookingModal` — escolhe o dia,
 *  o horário e vê "Agendamento reservado!"). Nada é enviado nem gravado.
 *
 *  Vai para o `body` (portal), fora da `.lp-lashmenu`: a landing zera
 *  margem/padding de tudo que está dentro dela (`landing-lpb.css`), o que
 *  desmontaria o modal do catálogo. O invólucro com `z-index` alto deixa o
 *  modal por cima do botão flutuante "Criar meu catálogo grátis". */
export function TechniqueBooking({ service, onClose }: { service: ProcedureItem; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Trava a rolagem da página e fecha no Esc (mesmo padrão do catálogo).
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  if (!mounted) return null;
  return createPortal(
    // `data-theme`: o modal do catálogo já tem o tema Luxury (scheduling-wizard.css).
    <div style={{ position: 'relative', zIndex: 1000 }} data-theme={getLandingTheme() === 'luxury' ? 'luxury' : undefined}>
      <FakeBookingModal
        service={service}
        onClose={onClose}
        onSuccessShown={() => trackFunnel('demo_booking_done', { service: service.title })}
      />
    </div>,
    document.body
  );
}
