import { useTranslation } from 'react-i18next';
import type { SubstageDto } from '../../api/generated';
import { Button, ButtonLink, Icon } from '../atoms';
import { LevelBars } from '../molecules';
import { gameName, substageTitle } from '../../game-text/trail-text';

/**
 * The parts of a stage: finished ones with ✓ and "Treinar" (a Treino livre of the part: done on the
 * trail, still there to practise), open ones as a card with the level and "Continuar" (only the
 * first gets the orange button), closed ones dashed.
 */
export function SubstageList({
  substages,
  onContinue,
  trainPath,
}: {
  substages: readonly SubstageDto[];
  onContinue: (substage: SubstageDto) => void;
  /** Where "Treinar" goes for a part done. */
  trainPath: (substage: SubstageDto) => string;
}) {
  const { t } = useTranslation();
  const firstOpen = substages.find((s) => s.state === 'open')?.substage;
  return (
    <ol className="flex flex-col gap-2">
      {substages.map((s) => {
        const title = substageTitle(t, s.substage);
        const game = gameName(t, s.game);
        if (s.state === 'open') {
          return (
            <li
              key={s.substage}
              className={`flex flex-col gap-3 rounded-2xl p-3.5 ${
                s.substage === firstOpen ? 'border-[3px] border-destaque' : 'border-2 border-primaria'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destaque text-base font-extrabold text-texto-sobre-destaque">
                  {s.number}
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="text-lg leading-6 font-extrabold">{title}</span>
                  <span className="text-base leading-6 text-texto-secundario">
                    {s.openedByTeacher ? `${game} · ${t('trail.openedByTeacherShort')}` : game}
                  </span>
                </span>
              </div>
              <LevelBars level={s.level} levels={s.levels} goodRounds={s.goodRounds} roundsNeeded={s.roundsNeeded} />
              {s.playable ? (
                <Button
                  variant={s.substage === firstOpen ? 'accent' : 'primary'}
                  fullWidth
                  onClick={() => onContinue(s)}
                  aria-label={`${t('trail.continue')}: ${title}`}
                >
                  {t('trail.continue')}
                </Button>
              ) : (
                <p className="rounded-xl bg-superficie px-4 py-3 text-base leading-6 text-texto-secundario">
                  {t('trail.notPlayableYet')}
                </p>
              )}
            </li>
          );
        }
        const done = s.state === 'done';
        return (
          <li
            key={s.substage}
            className={`flex min-h-16 items-center gap-3 rounded-2xl px-3.5 py-2.5 ${
              done ? 'border border-borda' : 'border-2 border-dashed border-vazio-borda'
            }`}
          >
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-full text-base font-extrabold ${
                done ? 'bg-acerto text-texto-sobre-acerto' : 'border-2 border-vazio-borda text-texto-secundario'
              }`}
            >
              {done ? <Icon name="check" size={22} /> : s.number}
            </span>
            <span className="flex flex-1 flex-col">
              <span className={`text-lg leading-6 font-bold ${done ? 'text-texto' : 'text-texto-secundario'}`}>
                {title}
              </span>
              <span className="text-base leading-6 text-texto-secundario">
                {s.state === 'comingSoon' ? `${game} · ${t('trail.comingSoon')}` : game}
              </span>
            </span>
            <span className="sr-only">{t(done ? 'trail.doneMark' : 'trail.lockedMark')}</span>
            {done && s.playable && (
              <ButtonLink to={trainPath(s)} className="shrink-0 px-4" aria-label={t('trail.trainPart', { title })}>
                {t('trail.train')}
              </ButtonLink>
            )}
          </li>
        );
      })}
    </ol>
  );
}
