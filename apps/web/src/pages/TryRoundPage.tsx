import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { resumableRound, useStartTrialRound, useStartTrialRoundWithoutClass } from '../api/generated';
import { SoundGate, TrialRoundResult } from '../components/organisms';
import { substageTitle } from '../game-text/trail-text';
import { TrailRound } from '../games/TrailRound';
import { needsListening, stageOf } from './trail-paths';
import { levelFrom, trialLevels, trialExitPath, tryLevelPath, variantFrom } from './trial-paths';

/**
 * A round of any part, for the teacher to know what they will give the class: the same round
 * of the student, at the level chosen. The API keeps it out of everything about the class.
 */
export function TryRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { classroomId, substage = '' } = useParams();
  const [search] = useSearchParams();
  const inClass = useStartTrialRound();
  const withoutClass = useStartTrialRoundWithoutClass();
  const stage = stageOf(substage);
  const level = levelFrom(search, trialLevels(substage));
  // T5-O19: the variant chosen (A when none), to see each one; nothing is recorded as a good round
  const variant = variantFrom(search, substage, level);
  const title = substageTitle(t, substage);
  const back = trialExitPath(classroomId, stage);

  return (
    <SoundGate needsSound={needsListening(substage)} exitTo={back}>
      <TrailRound
        open={() => {
          const data = { substage, level, ...(variant ? { variant } : {}) };
          return classroomId ? inClass.mutateAsync({ classroomId, data }) : withoutClass.mutateAsync({ data });
        }}
        // a variant (T5-O19) is not kept with the round: only the plain level is taken up again
        resume={variant ? undefined : async () => (await resumableRound({ flow: 'trial', substage, level })).round}
        note={t('trial.mode')}
        stageLabel={`${t('trail.crumbStage', { stage })} · ${title}`}
        substage={substage}
        exitTo={back}
        renderEnd={(end) => (
          <TrialRoundResult
            title={t('trial.resultTitle', { part: substage, title, level })}
            correct={end.correct}
            results={end.results}
            mistakes={end.mistakes}
            onPlayAgain={end.restart}
            onOtherLevel={() => void navigate(tryLevelPath(classroomId, substage, { level }))}
            backLabel={t(classroomId ? 'trial.backToClass' : 'trial.backToTrails')}
            onBack={() => void navigate(back)}
          />
        )}
      />
    </SoundGate>
  );
}
