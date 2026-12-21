import { missedCard } from '@clube/games';
import { groupUnits } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { PairsBoard, RhythmLine } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { groupLabel, unitsText } from '../game-text/rhythm-text';
import { type QuestionViewProps, resultOf } from './question-view';

/**
 * T5 · Pares about durations: 3 figures on the left and, in another order, 3 groups of the same
 * length (EP) or the 3 rests (RP). Linked like the notes of Pares; ✓ all 3, ~ 1, ✗ none.
 */
export function RhythmPairsView({ question, game, paused, errorLine, frame }: QuestionViewProps<'rhythmPairs'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const matches = grade?.result.correctPairs;
  const linked = grade && 'pairs' in grade.answer ? grade.answer.pairs : undefined;
  const rests = question.partners.every((g) => g.rest);
  const drawn = (groups: typeof question.cards) =>
    groups.map((group) => ({
      label: groupLabel(t, group),
      content: <RhythmLine option size="piece" groups={[group]} label="" />,
    }));
  const missed = matches && linked ? missedCard(matches, { pairs: linked }) : 0;
  const card = question.cards[missed];
  const result = grade ? resultOf(grade.result) : undefined;
  return (
    <RoundTemplate
      {...frame}
      question={t(rests ? 'rhythm.questions.pairsRests' : 'rhythm.questions.pairsGroups')}
      tight={Boolean(grade)}
      answers={
        <>
          <PairsBoard
            key={current}
            cards={[]}
            names={[]}
            drawings={{ cards: drawn(question.cards), partners: drawn(question.partners) }}
            disabled={game.pending !== undefined || paused}
            matches={matches}
            onReady={(pairs) => game.answer({ pairs })}
          />
          {errorLine}
        </>
      }
      feedback={
        grade &&
        result &&
        card && (
          <Feedback
            key={current}
            result={result}
            title={t(`rhythm.feedback.${result}`)}
            line={
              result === 'correct'
                ? t(rests ? 'rhythm.feedback.pairsRests' : 'rhythm.feedback.pairsGroups')
                : t('rhythm.feedback.value', {
                    name: groupLabel(t, card),
                    value: unitsText(t, groupUnits(card)),
                  })
            }
            onContinue={game.next}
          />
        )
      }
    />
  );
}
