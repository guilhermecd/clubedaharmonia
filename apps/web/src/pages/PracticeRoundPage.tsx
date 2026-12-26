import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import {
  type StartPracticeDtoGame,
  type StartPracticeDtoStage,
  resumableRound,
  useOpenPractice,
} from '../api/generated';
import { ModeResult, SoundGate } from '../components/organisms';
import { mixedRound } from '../games/opened-round';
import { TrailRound } from '../games/TrailRound';
import { mayNeedListening, stagePath } from './trail-paths';

/**
 * A Treino livre round: 10 questions of one game from the open parts of a stage, or of one part
 * (`part`) at every level reached there. From the stage screen (`from=trail`) it goes back there.
 */
export function PracticeRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const stage = (search.get('stage') ?? 'T1') as StartPracticeDtoStage;
  const part = search.get('part');
  const game = (search.get('game') ?? 'listen') as StartPracticeDtoGame;
  const fromTrail = part !== null && search.get('from') === 'trail';
  const open = useOpenPractice();
  const label = `${t('modes.practice.name')} · ${part ?? stage}`;
  const exitTo = fromTrail ? stagePath(stage) : '/student/practice';

  return (
    <SoundGate needsSound={part ? mayNeedListening(part) : game === 'listen'} exitTo={exitTo}>
      <TrailRound
        // a round of another part or game is another round (the same screen, a new search)
        key={part ?? game}
        open={() => open.mutateAsync({ data: part ? { stage, substage: part } : { stage, game } }).then(mixedRound)}
        resume={async () =>
          (
            await resumableRound(
              part ? { flow: 'free_practice', substage: part } : { flow: 'free_practice', stage, game },
            )
          ).round
        }
        stageLabel={label}
        exitTo={exitTo}
        renderEnd={(end) => (
          <ModeResult
            label={label}
            correct={end.correct}
            results={end.results}
            mistakes={end.mistakes}
            primary={{ label: t('modes.practice.playAgain'), onClick: end.restart }}
            secondary={{
              label: fromTrail ? t('trail.result.backToStage') : t('modes.practice.back'),
              onClick: () => void navigate(exitTo),
            }}
          />
        )}
      />
    </SoundGate>
  );
}
