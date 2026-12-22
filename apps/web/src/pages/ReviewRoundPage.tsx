import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { resumableRound, useOpenReview, useReviewList } from '../api/generated';
import { ModeResult, SoundGate } from '../components/organisms';
import { needsSound } from '../game-text/review-text';
import { mixedRound } from '../games/opened-round';
import { TrailRound } from '../games/TrailRound';
import { useSettings } from '../settings/useSettings';
import { LoadingText } from '../components/atoms';

/** A Revisão round: up to 10 of the errors on the list, asked again. */
export function ReviewRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const open = useOpenReview();
  const review = useReviewList();
  const { soundOn } = useSettings();
  const items = review.data?.items ?? [];
  const soundErrors = items.filter(needsSound).length;
  // with the sound off, the sound errors wait on the list and the others are asked
  const quiet = !soundOn && soundErrors < items.length;
  if (review.isPending) return <LoadingText className="p-6" text={t('round.loading')} />;
  const label = t('modes.review.name');
  const left = items.length;

  return (
    <SoundGate needsSound={soundErrors > 0 && !quiet} exitTo="/student/review">
      <TrailRound
        open={() => open.mutateAsync({ data: quiet ? { withoutSound: true } : {} }).then(mixedRound)}
        resume={async () => (await resumableRound({ flow: 'review' })).round}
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
    </SoundGate>
  );
}
