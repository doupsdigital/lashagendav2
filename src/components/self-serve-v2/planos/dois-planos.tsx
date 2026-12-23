'use client';

import React from 'react';
import { AnnualCard, GuaranteeSeal, MonthlyCard, type PlanosProps } from './cards';

/** "dois-planos": Mensal (cores simples) em cima / à esquerda, garantia no
 *  meio e Anual em destaque (rosa forte). Como era até 2026-12-22. */
export const DoisPlanos: React.FC<PlanosProps> = ({ onCheckout, onTrial }) => (
  <div className="lp-pricing-tier-grid lp-ss-tier-grid lpv2-plans">
    <MonthlyCard onCheckout={onCheckout} onTrial={onTrial} />
    <GuaranteeSeal />
    <AnnualCard onCheckout={onCheckout} />
  </div>
);
