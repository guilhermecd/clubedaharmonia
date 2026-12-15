import { useTranslation } from 'react-i18next';
import { Button, Heading } from '../atoms';
import { AnswerMarks, type QuestionResult, SoundCredits } from '../molecules';
import { type Mistake, mistakeLines } from './TrailRoundResult';

/**
 * End of a round the teacher was trying: right and wrong answers, then again, another level or
 * back to where they came from. No passing, no levels earned: the teacher has no place on the trail.
 */
export function TrialRoundResult({
  title,
  correct,
  results,
  mistakes,
  onPlayAgain,
  onOtherLevel,
  backLabel,
  onBack,
}: {
  /** "T2.3 · Toque a nota · nível 2". */
  title: string;
  correct: number;
  results: readonly QuestionResult[];
  mistakes: readonly Mistake[];
  onPlayAgain: () => void;
  onOtherLevel: () => void;
  /** "Voltar à turma" or "Voltar às Trilhas". */
  backLabel: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-5 py-8">
      <div className="flex flex-col gap-1">
        <p className="text-sm leading-5 font-semibold text-texto-secundario">{t('trial.mode')}</p>
        <p className="text-base leading-6 font-bold text-texto-secundario">{title}</p>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{t('round.resultTitle')}</h1>
        <p role="status" className="text-lg leading-7 text-texto">
          {t('trail.result.score', { correct, total: results.length })}
        </p>
      </div>
      <AnswerMarks results={results} />
      {mistakes.length > 0 && (
        <section aria-labelledby="mistakes" className="flex flex-col gap-2">
          <Heading level={2} size="card" id="mistakes">
            {t('trail.result.yourMistakes')}
          </Heading>
          <ul className="flex flex-col gap-1">
            {mistakeLines(t, mistakes).map((line) => (
              <li key={line} className="text-base leading-6 text-texto">
                {line}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-auto flex flex-col gap-3">
        <Button variant="accent" fullWidth onClick={onPlayAgain}>
          {t('round.playAgain')}
        </Button>
        <Button variant="secondary" fullWidth onClick={onOtherLevel}>
          {t('trial.otherLevel')}
        </Button>
        <Button variant="secondary" fullWidth onClick={onBack}>
          {backLabel}
        </Button>
        <SoundCredits className="text-center" />
      </div>
    </main>
  );
}
