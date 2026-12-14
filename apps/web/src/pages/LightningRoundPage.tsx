import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useCreateLightningRound } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { RoundResult } from '../components/organisms';
import { LightningStaffRound } from '../games/LightningStaffRound';
import { trialExit } from '../temporary/trial-paths';

/**
 * Lightning round T3 outside the trail: the temporary entry for teachers to try it
 * (see src/temporary). Students play it through the trail.
 */
export function LightningRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const draw = useCreateLightningRound();
  const [search] = useSearchParams();
  const home = user?.kind === 'teacher' ? trialExit(search) : '/student';
  return (
    <LightningStaffRound
      open={() => draw.mutateAsync({ data: { stage: 'T3' } })}
      stageLabel={t('lightning.stageTrebleReading')}
      exitTo={home}
      renderEnd={(end) => (
        <RoundResult
          correct={end.correct}
          total={end.total}
          onPlayAgain={end.restart}
          onBack={() => void navigate(home)}
        />
      )}
    />
  );
}
