import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useReviewList } from '../api/generated';
import { Alert, Button, Heading } from '../components/atoms';
import { StudentTemplate } from '../components/templates';
import { needsSound, reviewItemText } from '../game-text/review-text';
import { useSettings } from '../settings/useSettings';

/** Items shown before "e mais N". */
const SHOWN = 5;
/** Most errors in one Revisão round. */
const ROUND = 10;

/** Two dots: right answers given in the Revisão, out of the 2 that take an error off. */
function HitDots({ hits, label }: { hits: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="flex gap-1.5">
      {[0, 1].map((i) => (
        <span
          key={i}
          className={`size-3.5 rounded-full border-2 border-acerto ${i < hits ? 'bg-acerto' : 'bg-transparent'}`}
        />
      ))}
    </span>
  );
}

/** Revisão dos erros: the subjects missed, each one until 2 right answers here. */
export function ReviewPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const review = useReviewList();
  const items = review.data?.items ?? [];
  const { soundOn } = useSettings();
  // with the sound off, the sound errors wait; with nothing else, the round asks for the sound
  const soundErrors = items.filter(needsSound).length;
  const waiting = soundOn || soundErrors === items.length ? 0 : soundErrors;
  const toPlay = Math.min(items.length - waiting, ROUND);

  return (
    <StudentTemplate back={{ to: '/student', label: t('trail.backHome') }} crumb={t('modes.review.name')}>
      {review.isError && <Alert>{t('modes.review.loadError')}</Alert>}
      {review.data && items.length === 0 && (
        <p className="text-lg leading-7 text-texto-secundario">{t('modes.review.empty')}</p>
      )}
      {items.length > 0 && (
        <>
          <div className="flex flex-col gap-1">
            <Heading level={1} size="page">
              {t('modes.review.title', { count: items.length })}
            </Heading>
            <p className="text-lg leading-7 text-texto-secundario">{t('modes.review.intro')}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {items.slice(0, SHOWN).map((item) => {
              const text = reviewItemText(t, item);
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 rounded-2xl border border-borda bg-superficie px-4 py-3"
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-base leading-6 font-semibold text-texto-secundario">{text.label}</span>
                    <HitDots hits={item.hits} label={t('modes.review.hits', { hits: item.hits })} />
                  </span>
                  {text.origin && <span className="text-base leading-6 text-texto-secundario">{text.origin}</span>}
                  {text.context && <span className="text-base leading-6">{text.context}</span>}
                  <span className="text-2xl leading-8 font-extrabold">{text.subject}</span>
                  <span className="text-base leading-6 text-texto-secundario">{text.lastAnswer}</span>
                </li>
              );
            })}
          </ul>
          {items.length > SHOWN && (
            <p className="text-base text-texto-secundario">{t('modes.review.more', { count: items.length - SHOWN })}</p>
          )}
          {waiting > 0 && (
            <p className="rounded-xl bg-superficie p-4 text-lg leading-7 font-semibold">
              {t('modes.review.waitingSound', { count: waiting })}
            </p>
          )}
          <Button variant="accent" fullWidth onClick={() => void navigate('/student/review/play')}>
            {t('modes.review.play', { count: toPlay })}
          </Button>
        </>
      )}
    </StudentTemplate>
  );
}
