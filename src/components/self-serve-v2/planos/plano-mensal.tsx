'use client';

import React from 'react';
import { GuaranteeSeal, MonthlyCard, type PlanosProps } from './cards';

/** "plano-mensal": só o Mensal, com as cores de destaque do Anual e o selo
 *  "Acesso completo"; garantia logo abaixo. */
export const PlanoMensal: React.FC<PlanosProps> = ({ onCheckout, onTrial }) => (
  <div className="lp-pricing-tier-grid lp-pricing-tier-grid--single lp-ss-tier-grid lpv2-plans">
    <MonthlyCard onCheckout={onCheckout} onTrial={onTrial} destaque />
    <GuaranteeSeal />
  </div>
);
