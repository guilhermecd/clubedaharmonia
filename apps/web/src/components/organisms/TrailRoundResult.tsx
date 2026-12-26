import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import type { TrailOutcomeDto } from '../../api/generated';
import { Button, Card, Heading } from '../atoms';
import { AnswerMarks, EarnedStamp, LevelBars, type QuestionResult } from '../molecules';
import { substageTitle } from '../../game-text/trail-text';

/** A wrong answer of the round, already in words: "Era Lá. Você respondeu Si." */
export interface Mistake {
  right: string;
  chosen: string;
  /**
   * Ouça e responda: the part ("Subiu ou desceu"). The answer ("Som 2") changes at every draw,
   * so these errors are told by part, not by answer.
   */
  subject?: string;
}

/**
 * The mistakes of a round, one line per subject: "Subiu ou desceu: 4 erros." for sound
 * questions, "Era Ré. Você respondeu Dó. (2 vezes)" for notes.
 */
export function mistakeLines(t: TFunction, mistakes: readonly Mistake[]): string[] {
  const groups = new Map<string, { mistake: Mistake; count: number }>();
  for (const m of mistakes) {
    const key = m.subject !== undefined ? `subject:${m.subject}` : `note:${m.right}:${m.chosen}`;
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { mistake: m, count: 1 });
  }
  return [...groups.values()].map(({ mistake, count }) =>
    mistake.subject !== undefined
      ? t('trail.result.subjectLine', { subject: mistake.subject, count })
      : t('trail.result.mistakeLine', { right: mistake.right, chosen: mistake.chosen }) +
        (count > 1 ? ` ${t('modes.review.times', { count })}` : ''),
  );
}

/**
 * End of a trail round that did not finish the stage. With 8 or more ("passou"): the level
 * that opened, the levels of the part and the mistakes. With fewer ("quase"): the level
 * stays, where the student missed most, and the way back to the card. The stamp, after the grade,
 * only when the API says this round earned it (`stampEarned`). The part that opened next names the
 * button ("Continuar: Leia e toque") and opens it, card first; with none (stage done, the rest already open), "Voltar à etapa".
 */
export function TrailRoundResult({
  outcome,
  correct,
  results,
  mistakes,
  title,
  hasCard,
  onPlay,
  onBackToStage,
  onNextPart,
  onSeeCard,
}: {
  outcome: TrailOutcomeDto;
  correct: number;
  results: readonly QuestionResult[];
  mistakes: readonly Mistake[];
  /** "T2.3 · Toque a nota". */
  title: string;
  hasCard: boolean;
  /** Plays the part again, at its (new) level. */
  onPlay: () => void;
  onBackToStage: () => void;
  /** Opens the part that opened next ("Continuar: Leia e toque"): its card first, when it has one. */
  onNextPart: (substage: string) => void;
  onSeeCard: () => void;
}) {
  const { t } = useTranslation();
  const total = results.length;
  const passed = outcome.outcome !== 'repeat';
  const lastLevel = outcome.level === outcome.levels;
  const roundsLeft = outcome.roundsNeeded - outcome.goodRounds;
  const nextPart = outcome.nextSubstage;

  const heading = {
    repeat: t('trail.result.repeatTitle'),
    levelUp: t('trail.result.levelUp', { level: outcome.level }),
    goodRound: t('trail.result.goodRound'),
    substageDone: t('trail.result.substageDone'),
    stageDone: t('trail.result.substageDone'),
  }[outcome.outcome];

  // the notes missed most, at most two, by how often
  const counts = new Map<string, number>();
  for (const m of mistakes) counts.set(m.right, (counts.get(m.right) ?? 0) + 1);
  const mostMissed = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([note]) => note);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-5 py-8">
      <span className="text-base leading-6 font-bold text-texto-secundario">{title}</span>
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{heading}</h1>
        <p role="status" className="text-lg leading-7 text-texto">
          {t('trail.result.score', { correct, total })}{' '}
          {passed
            ? t('trail.result.needed', { pass: outcome.passScore })
            : t('trail.result.toPass', { pass: outcome.passScore })}
        </p>
      </div>
      <AnswerMarks results={results} />
      {outcome.stampEarned && <EarnedStamp substage={outcome.substage} />}

      <Card className="flex flex-col gap-2">
        <Heading level={2} size="card">
          {t('trail.result.levelsOfPart')}
        </Heading>
        <LevelBars
          level={outcome.level}
          levels={outcome.levels}
          goodRounds={outcome.goodRounds}
          roundsNeeded={outcome.roundsNeeded}
          done={outcome.outcome === 'substageDone'}
        />
        {passed && outcome.outcome !== 'substageDone' && (
          <p className="text-base leading-6 text-texto-secundario">
            {outcome.outcome === 'goodRound'
              ? t('trail.result.roundsLeft', { count: roundsLeft, pass: outcome.passScore })
              : lastLevel
                ? t('trail.result.lastLevelNeeds', { count: outcome.roundsNeeded, pass: outcome.passScore })
                : null}
          </p>
        )}
        {!passed && (
          <p className="text-base leading-6 text-texto-secundario">
            {t('trail.result.stayLevel', { level: outcome.level })}
          </p>
        )}
      </Card>

      {!passed && mostMissed.length > 0 && (
        <p className="text-lg leading-7 font-semibold">
          {t('trail.result.mostWrong', { notes: mostMissed.join(t('trail.result.and')) })}
        </p>
      )}
      {passed && mistakes.length > 0 && (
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
        {outcome.outcome === 'substageDone' ? (
          nextPart ? (
            <Button variant="accent" fullWidth onClick={() => onNextPart(nextPart)}>
              {t('trail.result.continueTo', { part: substageTitle(t, nextPart) })}
            </Button>
          ) : (
            <Button variant="accent" fullWidth onClick={onBackToStage}>
              {t('trail.result.backToStage')}
            </Button>
          )
        ) : (
          <>
            <Button variant="accent" fullWidth onClick={onPlay}>
              {outcome.outcome === 'levelUp'
                ? t('trail.result.nextLevel')
                : outcome.outcome === 'goodRound'
                  ? t('trail.result.oneMoreRound')
                  : t('trail.result.playAgain')}
            </Button>
            {!passed && hasCard ? (
              <Button variant="secondary" fullWidth onClick={onSeeCard}>
                {t('trail.result.seeCard')}
              </Button>
            ) : (
              <Button variant="secondary" fullWidth onClick={onBackToStage}>
                {t('trail.result.backToStage')}
              </Button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
