'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Cadeado à esquerda (telas de login); o input já deve ter `pl-9`. */
  withLockIcon?: boolean;
}

/** Campo de senha com "olhinho" para mostrar/esconder o que foi digitado
 *  (melhoria M1 da F14). O botão do olho fica por cima da borda direita:
 *  o `className` do input não precisa reservar espaço — o `pr-11` vem daqui. */
export function PasswordInput({ withLockIcon = false, className = '', ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      {withLockIcon && <Lock className="w-4 h-4 text-ink-faint absolute left-3 top-1/2 -translate-y-1/2" />}
      <input {...props} type={visible ? 'text' : 'password'} className={`${className} pr-11`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        // Não tira o foco do campo: no celular o teclado continua aberto.
        onMouseDown={(e) => e.preventDefault()}
        aria-label={visible ? 'Esconder senha' : 'Mostrar senha'}
        aria-pressed={visible}
        className="absolute right-0 top-0 h-full w-11 flex items-center justify-center text-ink-faint hover:text-ink-soft"
      >
        <Icon className="w-[18px] h-[18px]" />
      </button>
    </div>
  );
}
