import { useTranslation } from 'react-i18next';
import { Button } from '../atoms';

/** Simple end of a round: the score and what to do next. The full Result screen comes later. */
export function RoundResult({
  correct,
  total,
  onPlayAgain,
  onBack,
}: {
  correct: number;
  total: number;
  onPlayAgain: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <div className="flex flex-col gap-3">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{t('round.resultTitle')}</h1>
        <p role="status" className="text-[40px] leading-[44px] font-extrabold tracking-tight text-balance">
          {t('round.result', { correct, total })}
        </p>
      </div>
      <div className="flex w-full flex-col gap-3">
        <Button variant="accent" fullWidth onClick={onPlayAgain}>
          {t('round.playAgain')}
        </Button>
        <Button variant="secondary" fullWidth onClick={onBack}>
          {t('round.back')}
        </Button>
      </div>
      <p className="text-base text-texto-secundario">{t('credits.piano')}</p>
    </main>
  );
}
