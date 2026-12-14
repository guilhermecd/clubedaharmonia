import { findSubstage } from '@clube/games';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useStartTrailRound } from '../api/generated';
import { RoundResult, StageCompleted, TrailRoundResult, VolumeCheck } from '../components/organisms';
import { TrailRound } from '../games/TrailRound';
import { partCardPath, stageOf, stagePath } from './trail-paths';
import { substageTitle } from '../game-text/trail-text';

const VOLUME_CHECKED = 'clube.volumeChecked';

/** Parts with sounds to listen to: the volume test comes first, once per device. */
const hasListening = (substage: string) => {
  const part = findSubstage(substage)?.substage;
  return part?.game === 'listen' || substage === 'T2.8';
};

/**
 * A round of one part of the trail. The API picks the level and, after the 10th answer,
 * says what the round did (next level, part done, stage done); the end screen follows it.
 */
export function TrailRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { substage = '' } = useParams();
  const [search] = useSearchParams();
  const start = useStartTrailRound();
  const stage = stageOf(substage);
  const hasCard = findSubstage(substage)?.substage.hasCard ?? false;
  // the card counts as seen once, on the first round opened from it
  const cardSeen = useRef(search.get('card') === '1');
  const title = `${substage} · ${substageTitle(t, substage)}`;
  const [volumeChecked, setVolumeChecked] = useState(() => localStorage.getItem(VOLUME_CHECKED) === '1');

  if (hasListening(substage) && !volumeChecked) {
    return (
      <VolumeCheck
        onHeard={() => {
          localStorage.setItem(VOLUME_CHECKED, '1');
          setVolumeChecked(true);
        }}
      />
    );
  }

  return (
    <TrailRound
      open={async () => {
        const round = await start.mutateAsync({ data: { substage, cardSeen: cardSeen.current } });
        cardSeen.current = false;
        return round;
      }}
      stageLabel={`${t('trail.crumbStage', { stage })} · ${substageTitle(t, substage)}`}
      exitTo={stagePath(stage)}
      renderEnd={(end) => {
        const outcome = end.last?.trail;
        if (!outcome) {
          return (
            <RoundResult
              correct={end.correct}
              total={end.total}
              onPlayAgain={end.restart}
              onBack={() => void navigate(stagePath(stage))}
            />
          );
        }
        if (outcome.outcome === 'stageDone') {
          return (
            <StageCompleted
              outcome={outcome}
              onStartNext={() => void navigate(stagePath(outcome.nextStage ?? stage))}
              onHome={() => void navigate('/student')}
            />
          );
        }
        return (
          <TrailRoundResult
            outcome={outcome}
            correct={end.correct}
            results={end.results}
            mistakes={end.mistakes}
            title={title}
            hasCard={hasCard}
            onPlay={end.restart}
            onBackToStage={() => void navigate(stagePath(stage))}
            onSeeCard={() => void navigate(partCardPath(substage))}
          />
        );
      }}
    />
  );
}
