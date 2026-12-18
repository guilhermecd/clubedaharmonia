import { findSubstage } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useStartTrialRound, useStartTrialRoundWithoutClass } from '../api/generated';
import { SoundGate, TrialRoundResult } from '../components/organisms';
import { substageTitle } from '../game-text/trail-text';
import { TrailRound } from '../games/TrailRound';
import { needsListening, stageOf } from './trail-paths';
import { levelFrom, trialExitPath, tryLevelPath } from './trial-paths';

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
  const level = levelFrom(search, findSubstage(substage)?.substage.levels ?? 1);
  // ?version=2.0 tries a content version before it is switched on (the API takes it only where
  // parts can be previewed)
  const version = search.get('version');
  const title = substageTitle(t, substage, version ?? undefined);
  const back = trialExitPath(classroomId, stage);

  return (
    <SoundGate needsSound={needsListening(substage, version ?? undefined)} exitTo={back}>
      <TrailRound
        open={() => {
          const contentVersion =
            version === '2.0' ? ('2.0' as const) : version === '1.0' ? ('1.0' as const) : undefined;
          const data = { substage, level, ...(contentVersion ? { contentVersion } : {}) };
          return classroomId ? inClass.mutateAsync({ classroomId, data }) : withoutClass.mutateAsync({ data });
        }}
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
