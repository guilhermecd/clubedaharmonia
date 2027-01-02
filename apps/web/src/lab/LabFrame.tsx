import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Heading, Icon } from '../components/atoms';
import { useListen } from '../settings/sound-notice';

/** A group of choices, with its name. */
export interface LabOptions {
  /** The first group always has one: "Limpar" is on its line. */
  label?: string;
  content: ReactNode;
}

/**
 * The same places in every tab of the Laboratório: what was built, the keyboard, the two ways to
 * listen and the choices, with "Limpar" always at the top right of them. One column on a phone; on a
 * computer the choices go to the right.
 */
export function LabFrame({
  title,
  status,
  result,
  keyboard,
  canListen,
  onTogether,
  onOneByOne,
  options,
  canClear,
  onClear,
  hint,
}: {
  title: string;
  /** One line about what is chosen now ("3 de 6 notas marcadas"). */
  status: string;
  result: ReactNode;
  keyboard: ReactNode;
  canListen: boolean;
  onTogether: () => void;
  onOneByOne: () => void;
  options: readonly LabOptions[];
  canClear: boolean;
  onClear: () => void;
  /** What this tab is for, under the choices. */
  hint: string;
}) {
  const { t } = useTranslation();
  const listen = useListen();
  return (
    <div data-lab-frame className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-4">
        <section aria-label={t('lab.result')} className="flex flex-col gap-2 rounded-2xl border border-borda px-4 py-3">
          <div>
            <Heading level={2} size="section">
              {title}
            </Heading>
            <p role="status" className="text-base leading-6 font-semibold text-texto-secundario">
              {status}
            </p>
          </div>
          <div className="flex justify-center">{result}</div>
        </section>
        {keyboard}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="accent" disabled={!canListen} onClick={() => listen(onTogether)} className="px-2">
            <span className="flex items-center justify-center gap-2 text-base whitespace-nowrap sm:text-lg">
              <Icon name="speaker" size={22} />
              {t('lab.together')}
            </span>
          </Button>
          <Button variant="secondary" disabled={!canListen} onClick={() => listen(onOneByOne)} className="px-2">
            <span className="text-base sm:text-lg">{t('lab.oneByOne')}</span>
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
                    className="px-4"
                  >
                    <span className="text-base">{t('lab.clear')}</span>
                  </Button>
                )}
              </div>
            )}
            {content}
          </div>
        ))}
        <p className="rounded-xl bg-item-ativo px-4 py-3 text-base leading-6 font-semibold text-texto">{hint}</p>
      </div>
    </div>
  );
}
