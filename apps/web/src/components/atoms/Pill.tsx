import type { ReactNode } from 'react';
import { Icon } from './Icon';

const TONES = {
  /** Concluída, Passou: green with ✓ (never only the color). */
  done: 'bg-acerto-fundo text-texto border-acerto',
  /** Em andamento, Repetir: amber. */
  partial: 'bg-parcial-fundo text-texto border-parcial-borda',
  /** Venceu: solid amber, the one that asks for attention; never red. */
  overdue: 'bg-parcial text-texto-sobre-parcial border-parcial',
  /** Não começou, Treino: gray. */
  neutral: 'bg-superficie text-texto-secundario border-borda',
  /** Tarefa: the brand's dark orange as text, never as the answer color. */
  task: 'bg-superficie text-destaque-texto border-destaque',
} as const;

export type PillTone = keyof typeof TONES;

/** A short status label: "Concluída", "Repetir", "Tarefa". */
export function Pill({ tone, children, className = '' }: { tone: PillTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm leading-5 font-bold whitespace-nowrap ${TONES[tone]} ${className}`}
    >
      {tone === 'done' && <Icon name="check" size={16} />}
      {children}
    </span>
  );
}
