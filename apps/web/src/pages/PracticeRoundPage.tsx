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

/** A Treino livre round: 10 questions of one game from the open parts of a stage. */
export function PracticeRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const stage = (search.get('stage') ?? 'T1') as StartPracticeDtoStage;
  const game = (search.get('game') ?? 'listen') as StartPracticeDtoGame;
  const open = useOpenPractice();
  const label = `${t('modes.practice.name')} · ${stage}`;

  return (
    <SoundGate needsSound={game === 'listen'} exitTo="/student/practice">
      <TrailRound
        open={() => open.mutateAsync({ data: { stage, game } }).then(mixedRound)}
        resume={async () => (await resumableRound({ flow: 'free_practice', stage, game })).round}
        stageLabel={label}
        exitTo="/student/practice"
        renderEnd={(end) => (
          <ModeResult
            label={label}
            correct={end.correct}
            results={end.results}
            mistakes={end.mistakes}
            primary={{ label: t('modes.practice.playAgain'), onClick: end.restart }}
            secondary={{ label: t('modes.practice.back'), onClick: () => void navigate('/student/practice') }}
          />
        )}
      />
    </SoundGate>
  );
}
