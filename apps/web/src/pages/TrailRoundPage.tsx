import { findSubstage } from '@clube/games';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { resumableRound, useStartTrailRound } from '../api/generated';
import { RoundResult, SoundGate, StageCompleted, TrailRoundResult } from '../components/organisms';
import { TrailRound } from '../games/TrailRound';
import { needsListening, partCardPath, partStartPath, stageOf, stagePath } from './trail-paths';
import { substageTitle } from '../game-text/trail-text';

/**
 * A round of one part of the trail. The API picks the level and, after the 10th answer,
 * says what the round did (next level, part done, stage done); the end screen follows it.
 */
export function TrailRoundPage() {
  const { substage = '' } = useParams();
  // "Continuar: <parte>" goes from one part's round to the next on this same route: a new part, a new round
  return <PartRound key={substage} substage={substage} />;
}

function PartRound({ substage }: { substage: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const start = useStartTrailRound();
  const stage = stageOf(substage);
  const hasCard = findSubstage(substage)?.substage.hasCard ?? false;
  // the card counts as seen once, on the first round opened from it
  const cardSeen = useRef(search.get('card') === '1');
  const title = `${substage} · ${substageTitle(t, substage)}`;

  return (
    <SoundGate needsSound={needsListening(substage)} exitTo={stagePath(stage)}>
      <TrailRound
        open={async () => {
          const round = await start.mutateAsync({ data: { substage, cardSeen: cardSeen.current } });
          cardSeen.current = false;
          return round;
        }}
        resume={async () => (await resumableRound({ flow: 'trail', substage })).round}
        stageLabel={`${t('trail.crumbStage', { stage })} · ${substageTitle(t, substage)}`}
        substage={substage}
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
              // the part the API has just opened: it never had a round, so its card was never seen
              onNextPart={(next) =>
                void navigate(
                  partStartPath({
                    substage: next,
                    hasCard: findSubstage(next)?.substage.hasCard ?? false,
                    cardSeen: false,
                  }),
                )
              }
              onSeeCard={() => void navigate(partCardPath(substage))}
            />
          );
        }}
      />
    </SoundGate>
  );
}
