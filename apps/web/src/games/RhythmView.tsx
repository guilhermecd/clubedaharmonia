import type { PublicRhythmQuestion } from '@clube/games';
import { type RhythmGroup, stemOf, stemSide } from '@clube/theory';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/atoms';
import { AnswerGrid, RhythmLine, Staff } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import {
  groupLabel,
  lineLabel,
  rhythmFeedbackLine,
  rhythmOptionWords,
  rhythmQuestionText,
} from '../game-text/rhythm-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';

/**
 * T5 · Relâmpago about durations and stems: a figure, a rest, a line or a note on the staff, and
 * 2 to 4 answers. Answers of durations keep their order (the longest first), never shuffled.
 * Nothing sounds: the question is about the writing. After the answer, a note of the stem
 * questions shows its right stem.
 */
export function RhythmView({ question, game, paused, errorLine, frame }: QuestionViewProps<'rhythm'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const text = rhythmQuestionText(t, question);
  const words = question.options.map((o) => rhythmOptionWords(t, o));
  const chosenIndex = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingIndex = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightIndex = grade?.result.correctIndex;
  const right = rightIndex === undefined ? undefined : question.options[rightIndex];
  const drawn = question.options.every((o) => o.kind === 'symbol');
  const three = question.options.length === 3;

  return (
    <RoundTemplate
      {...frame}
      question={text.title}
      questionHint={grade ? undefined : text.hint}
      stimulus={<Stimulus question={question} answered={Boolean(grade)} />}
      tight={Boolean(grade) && (question.prompt.type === 'gap' || question.prompt.type === 'compareGroups')}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={words}
            correctIndex={rightIndex}
            chosenIndex={chosenIndex}
            pendingIndex={pendingIndex}
            onChoose={(index) => game.answer({ optionIndex: index })}
            keyboard={!paused}
            columns={three ? 3 : 2}
            compact={words.some((w) => w.length > 8)}
            cornerMark={drawn}
            plain={three && !drawn}
            renderOption={
              drawn
                ? (i) => {
                    const o = question.options[i]!;
                    return o.kind === 'symbol' ? (
                      <span className="flex w-full justify-center py-2" aria-hidden="true">
                        <RhythmLine option groups={[{ figure: o.figure, rest: o.rest, count: 1 }]} label="" />
                      </span>
                    ) : null;
                  }
                : three && grade
                  ? (i) => (
                      <span className="flex flex-col items-center" aria-hidden="true">
                        {i === rightIndex && <Icon name="check" />}
                        {i === chosenIndex && !grade.result.isCorrect && <Icon name="cross" />}
                        {words[i]}
                      </span>
                    )
                  : undefined
            }
          />
          {errorLine}
        </>
      }
      answersHint={shortcutsHint(t, question.options.length)}
      feedback={
        grade &&
        right && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={t(grade.result.isCorrect ? 'rhythm.feedback.correct' : 'rhythm.feedback.wrong')}
            line={rhythmFeedbackLine(t, question, right)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** What the question shows above the answers. */
function Stimulus({ question, answered }: { question: PublicRhythmQuestion; answered: boolean }): ReactNode {
  const { t } = useTranslation();
  const p = question.prompt;
  switch (p.type) {
    case 'name':
    case 'value':
      return <RhythmLine groups={[p.shown]} stem={p.stem} label={groupLabel(t, p.shown)} />;
    case 'stemDirection':
    case 'stemSide': {
      // the head alone until the answer; then its right stem
      const direction = p.type === 'stemSide' ? p.direction : stemOf(p.note, p.clefSign).direction;
      const stem = answered ? { direction, side: stemSide(direction) } : null;
      return (
        <Staff
          clef={p.clefSign}
          label={t(answered ? 'rhythm.labels.noteHeadStem' : 'rhythm.labels.noteHead', {
            way: t(`rhythm.labels.stemWay.${direction}`),
          })}
          notes={[{ note: p.note, stem, figure: p.figure }]}
        />
      );
    }
    case 'compareGroups':
      return (
        <div className="grid grid-cols-2 gap-3">
          {[p.first, p.second].map((group, i) => (
            <figure key={i} className="flex flex-col items-center gap-1">
              <RhythmLine groups={[group]} label={groupLabel(t, group)} />
              <figcaption className="text-base leading-6 font-bold">
                {t(i === 0 ? 'rhythm.labels.first' : 'rhythm.labels.second')}
              </figcaption>
            </figure>
          ))}
        </div>
      );
    case 'sum':
      return <RhythmLine groups={p.line} label={lineLabel(t, p.line)} />;
    case 'gap':
      return <GapLine line={p.line} gapAt={p.gapAt} />;
    default:
      return null;
  }
}

/** GAP: the line with an empty place where the missing figure goes. */
function GapLine({ line, gapAt }: { line: readonly RhythmGroup[]; gapAt: number }) {
  const { t } = useTranslation();
  const before = line.slice(0, gapAt);
  const after = line.slice(gapAt);
  const label = [
    ...before.map((g) => groupLabel(t, g)),
    t('rhythm.labels.gap'),
    ...after.map((g) => groupLabel(t, g)),
  ].join(', ');
  return (
    <div
      role="img"
      aria-label={t('rhythm.labels.line', { items: label })}
      className="flex items-center justify-center gap-1 rounded-2xl bg-superficie px-3 py-2 md:rounded-3xl"
    >
      {before.length > 0 && <RhythmLine option groups={before} label="" />}
      <span
        aria-hidden="true"
        className="h-14 w-11 shrink-0 rounded-lg border-[3px] border-dashed border-destaque md:h-16 md:w-12"
      />
      {after.length > 0 && <RhythmLine option groups={after} label="" />}
    </div>
  );
}
