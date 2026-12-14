import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { type StartPracticeDtoGame, type StartPracticeDtoStage, useOpenPractice } from '../api/generated';
import { ModeResult } from '../components/organisms';
import { TrailRound } from '../games/TrailRound';
import { useVolumeCheck } from '../hooks/useVolumeCheck';

/** A Treino livre round: 10 questions of one game from the open parts of a stage. */
export function PracticeRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const stage = (search.get('stage') ?? 'T1') as StartPracticeDtoStage;
  const game = (search.get('game') ?? 'listen') as StartPracticeDtoGame;
  const open = useOpenPractice();
  const volumeCheck = useVolumeCheck(game === 'listen');
  if (volumeCheck) return volumeCheck;
  const label = `${t('modes.practice.name')} · ${stage}`;

  return (
    <TrailRound
      open={() => open.mutateAsync({ data: { stage, game } })}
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
  );
}
