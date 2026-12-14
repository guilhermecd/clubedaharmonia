import { Link } from 'react-router';
import { Icon } from '../atoms';

export type StageRowState = 'done' | 'open' | 'locked' | 'comingSoon';

const BOX: Record<StageRowState, string> = {
  done: 'border border-borda bg-superficie-elevada',
  open: 'border-[3px] border-destaque bg-superficie-elevada',
  locked: 'border-2 border-dashed border-vazio-borda',
  comingSoon: 'border-2 border-dashed border-vazio-borda',
};

const DOT: Record<StageRowState, string> = {
  done: 'bg-acerto text-texto-sobre-acerto',
  open: 'bg-destaque text-texto-sobre-destaque',
  locked: 'border-2 border-vazio-borda text-texto-secundario',
  comingSoon: 'border-2 border-vazio-borda text-texto-secundario',
};

/**
 * One stage on the trail map: a mark (✓, the number, or a lock), the code and title, and a
 * line saying where it stands. Done and open stages are links to their parts.
 */
export function StageRow({
  state,
  code,
  number,
  title,
  detail,
  to,
}: {
  state: StageRowState;
  code: string;
  number: number;
  title: string;
  detail: string;
  to?: string;
}) {
  const content = (
    <>
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-base font-extrabold ${DOT[state]}`}
      >
        {state === 'done' ? (
          <Icon name="check" size={22} />
        ) : state === 'open' ? (
          number
        ) : (
          <Icon name="lock" size={18} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lg leading-6 font-bold text-texto">
          {code} · {title}
        </span>
        {detail && (
          <span
            className={`text-base leading-6 ${state === 'open' ? 'font-semibold text-texto' : 'text-texto-secundario'}`}
          >
            {detail}
          </span>
        )}
      </span>
      {to && <Icon name="forward" className="text-texto-secundario" />}
    </>
  );
  const box = `flex min-h-16 items-center gap-3.5 rounded-2xl px-3.5 py-2.5 ${BOX[state]}`;
  return to ? (
    <Link to={to} className={`${box} transition-colors hover:bg-superficie`}>
      {content}
    </Link>
  ) : (
    <div className={box}>{content}</div>
  );
}
