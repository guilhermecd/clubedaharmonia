import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useOpenReview, useReviewList } from '../api/generated';
import { ModeResult } from '../components/organisms';
import { TrailRound } from '../games/TrailRound';
import { useVolumeCheck } from '../hooks/useVolumeCheck';

/** A Revisão round: up to 10 of the errors on the list, asked again. */
export function ReviewRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const open = useOpenReview();
  const review = useReviewList();
  const withSound = (review.data?.items ?? []).some((i) => i.question.kind === 'listen');
  const volumeCheck = useVolumeCheck(withSound);
  if (review.isPending) return <p className="p-6 text-texto-secundario">{t('round.loading')}</p>;
  if (volumeCheck) return volumeCheck;
  const label = t('modes.review.name');
  const left = review.data?.items.length ?? 0;

  return (
    <TrailRound
      open={() => open.mutateAsync()}
      stageLabel={label}
      exitTo="/student/review"
      renderEnd={(end) => (
        <ModeResult
          label={label}
          correct={end.correct}
          results={end.results}
          mistakes={end.mistakes}
          primary={
            left > 0 ? { label: t('modes.review.again'), onClick: () => void navigate('/student/review') } : undefined
          }
          secondary={{ label: t('modes.result.backHome'), onClick: () => void navigate('/student') }}
        />
      )}
    />
  );
}
