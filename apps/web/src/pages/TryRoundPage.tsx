import { findSubstage } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useStartTrialRound } from '../api/generated';
import { SoundGate, TrialRoundResult } from '../components/organisms';
import { substageTitle } from '../game-text/trail-text';
import { TrailRound } from '../games/TrailRound';
import { needsListening, stageOf } from './trail-paths';
import { classTrailPath, levelFrom, tryLevelPath } from './trial-paths';

/**
 * A round of any part, for the teacher to know what they will give the class: the same round
 * of the student, at the level chosen. The API keeps it out of everything about the class.
 */
export function TryRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { classroomId = '', substage = '' } = useParams();
  const [search] = useSearchParams();
  const start = useStartTrialRound();
  const stage = stageOf(substage);
  const level = levelFrom(search, findSubstage(substage)?.substage.levels ?? 1);
  const title = substageTitle(t, substage);
  const back = classTrailPath(classroomId, stage);

  return (
    <SoundGate needsSound={needsListening(substage)} exitTo={back}>
      <TrailRound
        open={() => start.mutateAsync({ classroomId, data: { substage, level } })}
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
            onBack={() => void navigate(back)}
          />
        )}
      />
    </SoundGate>
  );
}
