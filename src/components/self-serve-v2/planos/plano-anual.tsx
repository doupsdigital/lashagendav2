'use client';

import React from 'react';
import { AnnualCard, GuaranteeSeal, type PlanosProps } from './cards';

/** "plano-anual": só o Anual, com as cores de hoje, selo "Acesso completo"
 *  e sem o "Economize…"; garantia logo abaixo. */
export const PlanoAnual: React.FC<PlanosProps> = ({ onCheckout, onTrial }) => (
  <div className="lp-pricing-tier-grid lp-pricing-tier-grid--single lp-ss-tier-grid lpv2-plans">
    <AnnualCard onCheckout={onCheckout} onTrial={onTrial} sozinho />
    <GuaranteeSeal />
  </div>
);
