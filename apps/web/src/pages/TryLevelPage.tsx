import { VARIANT_NAMES, type VariantName, findSubstage, variantsOf } from '@clube/games';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useOpenTrail } from '../api/open-trail';
import { Alert, Button, LoadingText } from '../components/atoms';
import { RadioCard } from '../components/molecules';
import { TeacherTemplate } from '../components/templates';
import { gameName, levelText, substageTitle } from '../game-text/trail-text';
import { stageOf } from './trail-paths';
import { levelFrom, trialLevels, trialExitPath, tryCardPath, tryPlayPath, variantFrom } from './trial-paths';

/** The teacher picks the level of the part to try, each with what it asks. Starts on level 1. */
export function TryLevelPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { classroomId, substage = '' } = useParams();
  const [search] = useSearchParams();
  // only a part open here, as the API says (the API refuses the others anyway)
  const openTrail = useOpenTrail();
  const part = openTrail && findSubstage(substage, openTrail)?.substage;
  const levels = trialLevels(substage);
  // a level and, in a level played in variants (T5-O19: A, B, C), which one
  const [choice, setChoice] = useState<{ level: number; variant?: VariantName | undefined }>(() => {
    const level = levelFrom(search, levels);
    return {
      level,
      variant: variantFrom(search, substage, level) ?? VARIANT_NAMES.slice(0, variantsOf(substage, level))[0],
    };
  });
  const back = {
    to: trialExitPath(classroomId, stageOf(substage)),
    label: t(classroomId ? 'teaching.trail.title' : 'trails.title'),
  };

  if (!openTrail) {
    return (
      <TeacherTemplate title={substage} back={back}>
        <LoadingText />
      </TeacherTemplate>
    );
  }
  if (!part?.assetsReady) {
    return (
      <TeacherTemplate title={substage} back={back}>
        <Alert>{t('trial.notFound')}</Alert>
      </TeacherTemplate>
    );
  }
  // the card shows on entering the part, not when only changing the level after a round
  const toCard = part.hasCard && !search.has('again');
  return (
    <TeacherTemplate title={`${part.id} · ${substageTitle(t, part.id)}`} back={back}>
      <p className="-mt-3 text-base leading-6 text-texto-secundario">{gameName(t, part.game)}</p>
      <form
        className="flex w-full max-w-prose flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void navigate((toCard ? tryCardPath : tryPlayPath)(classroomId, part.id, choice.level, choice.variant));
        }}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3 text-xl leading-7 font-bold">{t('trial.chooseLevel')}</legend>
          {Array.from({ length: levels }, (_, i) => i + 1).flatMap((n) => {
            const variants = VARIANT_NAMES.slice(0, variantsOf(part.id, n));
            return (variants.length > 0 ? variants : [undefined]).map((variant) => (
              <RadioCard
                key={`${n}${variant ?? ''}`}
                group="level"
                value={`${n}${variant ?? ''}`}
                size="small"
                title={variant ? t('trial.levelVariant', { level: n, variant }) : t('trial.level', { level: n })}
                line={levelText(t, part.id, n)}
                checked={n === choice.level && variant === choice.variant}
                onChoose={() => setChoice({ level: n, variant })}
              />
            ));
          })}
        </fieldset>
        <Button type="submit" variant="accent" fullWidth>
          {t(toCard ? 'trial.next' : 'trail.card.start')}
        </Button>
      </form>
    </TeacherTemplate>
  );
}
