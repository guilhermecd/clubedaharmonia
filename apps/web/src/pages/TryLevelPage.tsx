import { findSubstage, isPlayableSubstage, levelsOf } from '@clube/games';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Alert, Button } from '../components/atoms';
import { TeacherTemplate } from '../components/templates';
import { cardText, gameName, levelText, substageTitle } from '../game-text/trail-text';
import { stageOf } from './trail-paths';
import { levelFrom, trialLevels, trialExitPath, tryCardPath, tryPlayPath } from './trial-paths';

/** The teacher picks the level of the part to try, each with what it asks. Starts on level 1. */
export function TryLevelPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { classroomId, substage = '' } = useParams();
  const [search] = useSearchParams();
  const part = findSubstage(substage)?.substage;
  const version = search.get('version') ?? undefined;
  const levels = trialLevels(substage, version);
  const [level, setLevel] = useState(() => levelFrom(search, levels));
  const back = {
    to: trialExitPath(classroomId, stageOf(substage)),
    label: t(classroomId ? 'teaching.trail.title' : 'trails.title'),
  };

  // in development, parts still being built can be tried too (the API needs PREVIEW_PARTS)
  const preview = import.meta.env.DEV && isPlayableSubstage(substage);
  if (!part || !(part.assetsReady || preview)) {
    return (
      <TeacherTemplate title={substage} back={back}>
        <Alert>{t('trial.notFound')}</Alert>
      </TeacherTemplate>
    );
  }
  // the card shows on entering the part, not when only changing the level after a round
  // a part with a card in 2.0 only (T1 v2.0) shows it there too
  const toCard =
    (part.hasCard || (version === '2.0' && Boolean(cardText(t, part.id, version)))) && !search.has('again');
  return (
    <TeacherTemplate title={`${part.id} · ${substageTitle(t, part.id)}`} back={back}>
      <p className="-mt-3 text-base leading-6 text-texto-secundario">{gameName(t, part.game)}</p>
      <form
        className="flex w-full max-w-prose flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          // ?version=2.0 goes on to the card and the round
          void navigate((toCard ? tryCardPath : tryPlayPath)(classroomId, part.id, level, version));
        }}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3 text-xl leading-7 font-bold">{t('trial.chooseLevel')}</legend>
          {Array.from({ length: part.assetsReady ? levels : levelsOf(part.id) }, (_, i) => i + 1).map((n) => (
            <label
              key={n}
              className={`grid min-h-15 cursor-pointer grid-cols-[auto_1fr] items-center gap-x-3 rounded-2xl border-2 px-4 py-1.5 ${
                n === level ? 'border-primaria bg-superficie' : 'border-borda'
              }`}
            >
              <input
                type="radio"
                name="level"
                value={n}
                checked={n === level}
                onChange={() => setLevel(n)}
                className="row-span-2 size-5 accent-primaria"
              />
              <span className="text-base leading-6 font-bold">{t('trial.level', { level: n })}</span>
              <span className="text-base leading-6 text-texto-secundario">{levelText(t, part.id, n, version)}</span>
            </label>
          ))}
        </fieldset>
        <Button type="submit" variant="accent" fullWidth>
          {t(toCard ? 'trial.next' : 'trail.card.start')}
        </Button>
      </form>
    </TeacherTemplate>
  );
}
