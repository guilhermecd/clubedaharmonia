import type { KeyCard } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { KeyStaffView, PairsBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { keyCardWords, keyPairsFeedback, keyPairsTitle, keyStaffLabel } from '../game-text/keysig-text';
import { isIntervalPairs, intervalPairsFeedback } from '../game-text/interval-text';
import { chordPairsFeedback, contextText, isChordPairs } from '../game-text/chord-text';
import { ContextLine } from './ChordView';
import { type QuestionViewProps, resultOf } from './question-view';

/**
 * T9 · Pares (AC03, AC11, AC18, AC27): three cards linked to three, one each. A key signature is
 * drawn on a small staff of its clef; numbers, functions, counts and scales are written. AC03 shows
 * the staff with its numbered parts above the cards. ✓ all 3, ~ 1, ✗ none. Nothing sounds: the
 * question is about the writing.
 */
export function KeyPairsView({ question, game, paused, frame }: QuestionViewProps<'keyPairs'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const matches = grade?.result.correctPairs;
  const drawn = (cards: readonly KeyCard[]) =>
    cards.map((card) => ({
      label: keyCardWords(t, card),
      content:
        card.kind === 'key' ? (
          <span className="flex w-full justify-center">
            <KeyStaffView option staff={{ clef: card.clef, signs: card.signs, notes: [] }} label="" />
          </span>
        ) : (
          <span className="text-lg leading-6 font-extrabold">{keyCardWords(t, card)}</span>
        ),
    }));
  const result = grade ? resultOf(grade.result) : undefined;
  // T10: the links are said, in classes and semitones
  const feedback =
    result &&
    (isIntervalPairs(question) && matches
      ? intervalPairsFeedback(t, question, matches, (card) => keyCardWords(t, card), result)
      : isChordPairs(question) && matches
        ? chordPairsFeedback(t, question, matches, (card) => keyCardWords(t, card), result)
        : keyPairsFeedback(t, question, result));
  return (
    <RoundTemplate
      {...frame}
      beside={Boolean(question.context)}
      question={keyPairsTitle(t, question)}
      stimulus={
        question.staff ? (
          <KeyStaffView staff={question.staff} label={keyStaffLabel(t, question.staff)} />
        ) : (
          question.context && <ContextLine>{contextText(t, question.context)}</ContextLine>
        )
      }
      tight={Boolean(grade)}
      answers={
        <PairsBoard
          key={current}
          cards={[]}
          names={[]}
          words={isIntervalPairs(question) || isChordPairs(question) || question.ask === 'relatives'}
          drawings={{ cards: drawn(question.left), partners: drawn(question.right) }}
          disabled={game.pending !== undefined || paused}
          matches={matches}
          onReady={(pairs) => game.answer({ pairs })}
        />
      }
      feedback={
        grade &&
        feedback &&
        result && (
          <Feedback key={current} result={result} title={feedback.title} line={feedback.line} onContinue={game.next} />
        )
      }
    />
  );
}
