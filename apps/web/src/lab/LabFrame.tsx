import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Heading, Icon } from '../components/atoms';
import { CheckboxField } from '../components/molecules';
import { useListen } from '../settings/sound-notice';

/** A group of choices, with its name. */
export interface LabOptions {
  /** The first group always has one: "Limpar" is on its line. */
  label?: string;
  content: ReactNode;
}

/** One of the two buttons that play what was built. */
export interface LabListen {
  label: string;
  onClick: () => void;
}

/**
 * The same places in every tab of the Laboratório: what was built, the keyboard, the two ways to
 * listen and the choices, with "Limpar" always at the top right of them. One column on a phone; on a
 * computer the choices go to the right.
 */
export function LabFrame({
  title,
  symbol,
  status,
  result,
  keyboard,
  canListen = true,
  listen: [first, second],
  options,
  canClear,
  onClear,
  names,
  onNames,
  hint,
  hintAction,
}: {
  title: string;
  /** What was built, in short ("3M"), big at the right of the title. */
  symbol?: string;
  /** One line about what is chosen now ("3 de 6 notas marcadas"). */
  status: string;
  result: ReactNode;
  keyboard: ReactNode;
  canListen?: boolean;
  listen: readonly [LabListen, LabListen];
  options: readonly LabOptions[];
  canClear: boolean;
  onClear: () => void;
  /** "Mostrar os nomes nas teclas". */
  names: boolean;
  onNames: (names: boolean) => void;
  /** What this tab is for, or what was built, under the choices. */
  hint: string;
  hintAction?: LabListen | undefined;
}) {
  const { t } = useTranslation();
  const withSound = useListen();
  return (
    <div data-lab-frame className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-4">
        <section aria-label={t('lab.result')} className="flex flex-col gap-2 rounded-2xl border border-borda px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Heading level={2} size="section">
                {title}
              </Heading>
              <p role="status" className="text-base leading-6 font-semibold text-texto-secundario">
                {status}
              </p>
            </div>
            {symbol && (
              <span className="text-4xl leading-10 font-extrabold whitespace-nowrap text-texto">{symbol}</span>
            )}
          </div>
          <div className="flex justify-center">{result}</div>
        </section>
        {keyboard}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="accent" disabled={!canListen} onClick={() => withSound(first.onClick)} className="px-2">
            <span className="flex items-center justify-center gap-2 text-base whitespace-nowrap sm:text-lg">
              <Icon name="speaker" size={22} />
              {first.label}
            </span>
          </Button>
          <Button variant="secondary" disabled={!canListen} onClick={() => withSound(second.onClick)} className="px-2">
            <span className="text-base sm:text-lg">{second.label}</span>
          </Button>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {options.map(({ label, content }, i) => (
          <div key={label ?? i} className="flex flex-col gap-2">
            {label && (
              <div className="flex min-h-6 items-center justify-between gap-3">
                <span className="text-base font-bold text-texto-secundario">{label}</span>
                {i === 0 && (
                  <Button
                    variant="secondary"
                    disabled={!canClear}
                    aria-label={t('lab.clearLabel')}
                    onClick={onClear}
                    className="pr-4 pl-3"
                  >
                    <span className="flex items-center gap-1.5 text-base">
                      <Icon name="trash" size={20} />
                      {t('lab.clear')}
                    </span>
                  </Button>
                )}
              </div>
            )}
            {content}
          </div>
        ))}
        <CheckboxField label={t('lab.showNames')} checked={names} onChange={() => onNames(!names)} />
        <p className="rounded-xl bg-item-ativo px-4 py-3 text-base leading-6 font-semibold text-texto">{hint}</p>
        {hintAction && (
          <Button variant="secondary" onClick={hintAction.onClick} className="self-start px-4">
            <span className="text-base">{hintAction.label}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
