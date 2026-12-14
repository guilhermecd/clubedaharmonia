import { Icon } from '../atoms';

/** State of a stage for one student on the class trail (as the API sends it). */
export type TrailCellState = 'done' | 'current' | 'openedByTeacher' | 'open' | 'locked' | 'comingSoon';

const LOOK: Record<TrailCellState, string> = {
  done: 'bg-acerto-fundo text-texto border-acerto',
  current: 'bg-parcial-fundo text-texto border-parcial-borda font-extrabold',
  openedByTeacher: 'bg-primaria text-texto-sobre-primaria border-primaria',
  open: 'bg-superficie text-texto border-borda',
  locked: 'bg-transparent text-texto-secundario border-dashed border-vazio-borda',
  comingSoon: 'bg-transparent text-texto-desabilitado border-dashed border-borda',
};

/**
 * One cell of the class trail: ✓ when done, the part code ("2.3") where the student is,
 * filled blue when a teacher opened it, dashed when closed. The words go in `label`.
 */
export function TrailCell({
  state,
  part,
  label,
  byTeacher = false,
}: {
  state: TrailCellState;
  part?: string | null;
  label: string;
  /** The current stage was opened by hand: blue, with the part code. */
  byTeacher?: boolean;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex align-middle h-8 w-11 items-center justify-center rounded-lg border-2 text-sm leading-5 font-bold ${LOOK[state === 'current' && byTeacher ? 'openedByTeacher' : state]}`}
    >
      {state === 'done' && <Icon name="check" size={18} />}
      {state === 'current' && part ? part.slice(1) : null}
      {state === 'openedByTeacher' && <Icon name="lock-open" size={16} />}
    </span>
  );
}
