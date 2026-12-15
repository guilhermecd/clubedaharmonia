import { findStage } from '@clube/games';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gameName, stageTitle, substageTitle } from '../../game-text/trail-text';
import { Button, Card, Heading } from '../atoms';

/**
 * The parts of a stage, under the class's trail: the teacher tries any ready one, open to the
 * class or not. It comes into view when it opens, since a long class pushes it down.
 */
export function TryPartsList({ stage, onTry }: { stage: string; onTry: (substage: string) => void }) {
  const { t } = useTranslation();
  const section = useRef<HTMLElement>(null);
  const parts = findStage(stage)?.substages ?? [];
  useEffect(() => {
    // jsdom has no scrollIntoView
    section.current?.scrollIntoView?.({ block: 'start' });
  }, [stage]);

  return (
    <section ref={section} aria-labelledby="try-parts-title" className="flex scroll-mt-20 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Heading level={2} size="section" id="try-parts-title">
          {t('trial.partsTitle', { stage, title: stageTitle(t, stage) })}
        </Heading>
        <p className="max-w-prose text-base leading-6 text-texto-secundario">{t('trial.partsHint')}</p>
      </div>
      <Card as="ul" padding="none">
        {parts.map((p, i) => (
          <li
            key={p.id}
            className={`flex items-center justify-between gap-3 px-4 py-3 sm:px-6 ${i > 0 ? 'border-t border-borda' : ''}`}
          >
            <span className="flex min-w-0 flex-col">
              <span className="text-base leading-6 font-bold text-texto">
                {p.id} · {substageTitle(t, p.id)}
              </span>
              <span className="text-sm leading-5 text-texto-secundario">
                {gameName(t, p.game)} · {t('trial.levelCount', { count: p.levels })}
              </span>
            </span>
            <Button
              variant="secondary"
              className="shrink-0 px-4 text-base"
              disabled={!p.assetsReady}
              aria-label={p.assetsReady ? t('trial.tryPart', { part: p.id }) : undefined}
              onClick={() => onTry(p.id)}
            >
              {p.assetsReady ? t('trial.try') : t('trail.comingSoon')}
            </Button>
          </li>
        ))}
      </Card>
    </section>
  );
}
