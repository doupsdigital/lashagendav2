/** Leque de cílios (2026-12-15, só em `/lash-nova`) — adaptado de
 *  `LashFan.tsx` da versão experimental. 43 fios afinados que saem da
 *  pálpebra e se curvam para fora; cada fio guarda a própria origem e um
 *  atraso que cresce do centro para os cantos (usado no desktop, onde o
 *  leque abre fio a fio — no celular abre inteiro de uma vez, ver
 *  `landing-v2.css`, bloco 3). */
const HAIRS = 43;
const round = (n: number) => Number(n.toFixed(1));

// Cada fio é um traço afinado que sai da pálpebra e se curva para fora.
const hairs = Array.from({ length: HAIRS }, (_, i) => {
  const t = i / (HAIRS - 1);
  const side = t * 2 - 1;
  const angle = Math.PI * (1.08 + t * 0.84);
  const x = 500 + Math.cos(angle) * 300;
  const y = 560 + Math.sin(angle) * 260;
  const length = 190 + 70 * Math.cos(side * 1.2) + (i % 3) * 16;
  const lean = angle + side * 0.16;
  const curl = lean + side * 0.42;
  const cx = x + Math.cos(lean) * length * 0.55;
  const cy = y + Math.sin(lean) * length * 0.55;
  const tx = cx + Math.cos(curl) * length * 0.5;
  const ty = cy + Math.sin(curl) * length * 0.5;
  const wx = Math.cos(angle + Math.PI / 2) * 4;
  const wy = Math.sin(angle + Math.PI / 2) * 4;
  return {
    d: `M${round(x - wx)} ${round(y - wy)}Q${round(cx - wx * 0.6)} ${round(cy - wy * 0.6)} ${round(tx)} ${round(ty)}Q${round(cx + wx * 0.6)} ${round(cy + wy * 0.6)} ${round(x + wx)} ${round(y + wy)}Z`,
    origin: `${round(x)}px ${round(y)}px`,
    // Cresce do centro da pálpebra para os dois cantos.
    order: Math.abs(i - (HAIRS - 1) / 2),
  };
});

export function LashFan({ step = 0.025 }: { step?: number }) {
  return (
    <svg viewBox="0 0 1000 600" className="lpv2-fan" aria-hidden="true">
      {hairs.map(({ d, origin, order }, i) => (
        <path key={i} d={d} style={{ transformOrigin: origin, animationDelay: `${(order * step).toFixed(3)}s` }} />
      ))}
    </svg>
  );
}
