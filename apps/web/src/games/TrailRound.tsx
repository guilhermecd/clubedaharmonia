import { type PublicQuestion, type TrailAnswer, findSubstage, gameOf, missedCard, missedNote } from '@clube/games';
import { type Letter, noteAtStep } from '@clube/theory';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type AnswerResultDto, type TrailQuestionDto, useSubmitAnswer } from '../api/generated';
import { preloadPiano } from '../audio/piano';
import { Alert, Button } from '../components/atoms';
import { RoundBar } from '../components/molecules';
import { ExitDialog, type Mistake } from '../components/organisms';
import { findMistake, keyChoiceMistake, letterName } from '../game-text/keyboard-text';
import { listenQuestionText, optionLabel } from '../game-text/listen-text';
import { optionWords } from '../game-text/option-words';
import { noteOfStaffText } from '../game-text/staff-game-text';
import { gameName, substageTitle } from '../game-text/trail-text';
import { noteName } from '../game-text/treble-reading-text';
import { nearestStep } from '../game-text/write-text';
import { useRound } from '../hooks';
import { FindView } from './FindView';
import { LightningView } from './LightningView';
import { ListenView } from './ListenView';
import { PairsView } from './PairsView';
import { PlaceView } from './PlaceView';
import type { RoundEnd } from './round-end';
import { KeySequenceView } from './KeySequenceView';
import { SameNoteView } from './SameNoteView';
import { SequenceView } from './SequenceView';
import { SpotView } from './SpotView';
import { ChangesView } from './ChangesView';
import { SoundSequenceView } from './SoundSequenceView';
import { StatementView } from './StatementView';
import { StemSpotView } from './StemSpotView';
import { toQuestion } from './to-question';

/**
 * A round of the trail, whatever the part asks: a note on the staff, a lit key or a text
 * with 4 names (Relâmpago), or a keyboard to tap (Ache no instrumento). A review part mixes
 * them in the same round. The API opens the round and grades each answer; this screen
 * explains the grade. Every key tapped sounds.
 */
export function TrailRound({
  open,
  note,
  stageLabel,
  substage,
  exitTo,
  renderEnd,
}: {
  open: () => Promise<{ sessionId: string; questions: (TrailQuestionDto & { substage?: string })[] }>;
  /** A small line above the question ("Modo professor..."). */
  note?: string;
  stageLabel: string;
  /** The trail part played; mixed rounds (practice, challenge, review) say it per question. */
  substage?: string;
  exitTo: string;
  renderEnd: (end: RoundEnd) => ReactNode;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const submit = useSubmitAnswer();
  const [exitOpen, setExitOpen] = useState(false);
  // the part of each question (mixed rounds), to tell sound errors by part
  const [parts, setParts] = useState<(string | undefined)[]>([]);
  const game = useRound<PublicQuestion, TrailAnswer, AnswerResultDto>({
    open: async () => {
      preloadPiano();
      const opened = await open();
      setParts(opened.questions.map((q) => q.substage));
      return { sessionId: opened.sessionId, questions: opened.questions.map(toQuestion) };
    },
    submit: ({ sessionId, position, answer, timeMs }) =>
      submit.mutateAsync({
        sessionId,
        data: {
          position,
          timeMs,
          ...('keys' in answer
            ? { keys: [...answer.keys] }
            : 'pairs' in answer
              ? { pairs: [...answer.pairs] }
              : 'names' in answer
                ? { names: [...answer.names] }
                : 'order' in answer
                  ? { order: [...answer.order] }
                  : 'optionIndexes' in answer
                    ? { optionIndexes: [...answer.optionIndexes] }
                    : answer),
        },
      }),
  });
  const { round, question, current } = game;

  const exit = () => {
    if (game.graded.length === 0) void navigate(exitTo);
    else setExitOpen(true);
  };

  if (game.finished && round) {
    const mistakes: Mistake[] = game.graded.flatMap((g, i) => {
      if (g.result.isCorrect) return [];
      const q = round.questions[i]!;
      if (q.kind === 'find' && 'keys' in g.answer) {
        return [findMistake(t, q.prompt, g.answer.keys, g.result.correctKeys ?? [])];
      }
      if (q.kind === 'listen' && 'optionIndex' in g.answer) {
        const right = q.options[g.result.correctIndex ?? -1];
        const chosen = q.options[g.answer.optionIndex];
        const part = parts[i] ?? substage;
        const subject = part ? substageTitle(t, part) : listenQuestionText(t, q).title;
        return right && chosen ? [{ right: optionLabel(t, right), chosen: optionLabel(t, chosen), subject }] : [];
      }
      if (q.kind === 'spot') return [{ right: '', chosen: '', subject: gameName(t, 'spot') }];
      if (q.kind === 'stemSpot')
        return [{ right: '', chosen: '', subject: substageTitle(t, parts[i] ?? 'T4.8', '1.0') }];
      if (q.kind === 'sameNote') {
        const chosen = 'optionIndex' in g.answer ? q.options[g.answer.optionIndex]! : q.note;
        // the same name an octave lower would say "Era Lá. Você respondeu Lá."
        const same = chosen.note.letter === q.note.note.letter;
        const names = { right: letterName(q.note.note.letter), chosen: letterName(chosen.note.letter) };
        return [{ ...names, ...(same ? { subject: substageTitle(t, parts[i] ?? 'T4.5') } : {}) }];
      }
      if (q.kind === 'place') {
        const step = 'step' in g.answer ? g.answer.step : 0;
        const nameAt = (at: number) => letterName(noteAtStep(at, q.clefSign ?? 'treble').note.letter);
        const right = nameAt(nearestStep(g.result.correctSteps ?? [step], step));
        const chosen = nameAt(step);
        // in another octave, "Era Lá. Você respondeu Lá." would say nothing
        return [{ right, chosen, ...(right === chosen ? { subject: gameName(t, 'place') } : {}) }];
      }
      if (q.kind === 'pairs') {
        const card = missedCard(g.result.correctPairs ?? [], g.answer);
        const linked = 'pairs' in g.answer ? (g.answer.pairs[card] ?? 0) : 0;
        return [
          {
            right: letterName(q.cards[card]!.note.note.letter),
            chosen: letterName(q.partners?.[linked]?.note.note.letter ?? q.names[linked]!),
          },
        ];
      }
      if (q.kind === 'sequence') {
        const names = (g.result.correctNames ?? []) as Letter[];
        const at = missedNote(names, g.answer);
        const given = 'names' in g.answer ? g.answer.names[at] : undefined;
        return names[at] && given ? [{ right: letterName(names[at]), chosen: letterName(given) }] : [];
      }
      if (q.kind === 'find') return [];
      const rightAt = g.result.correctIndex ?? -1;
      const chosenAt = 'optionIndex' in g.answer ? g.answer.optionIndex : -1;
      if (q.kind === 'keyChoice') return [keyChoiceMistake(t, q, q.options[rightAt]!, q.options[chosenAt]!)];
      const chosen = optionWords(t, q, chosenAt);
      const right = optionWords(t, q, rightAt);
      if (!right || !chosen) return [];
      if (q.kind !== 'staffText') return [{ right, chosen }];
      // "Nota 2" is a note with a name; "Esta nota é o Mi?": the name of the note shown
      const name = noteName(noteOfStaffText(q, rightAt).note);
      if (q.ask === 'whichNote') return [{ right: name, chosen: noteName(noteOfStaffText(q, chosenAt).note) }];
      if (q.ask === 'isNote' || q.ask === 'isG') {
        // "Esta nota é o Mi?" — "Sim" means the student took it for a Mi
        const asked = noteName({ letter: q.letter ?? 'G', accidental: 0 });
        return [{ right: name, chosen: q.options[chosenAt] === 'yes' ? asked : t('keyChoice.otherNote') }];
      }
      // "Nota 2" and "Linha" say nothing alone: grouped by part, like the sounds
      const part = parts[i] ?? substage;
      return [{ right, chosen, ...(part ? { subject: substageTitle(t, part) } : {}) }];
    });
    return renderEnd({
      correct: game.correctCount,
      total: round.questions.length,
      results: game.results,
      mistakes,
      last: game.lastResult,
      restart: game.restart,
    });
  }

  if (!question) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        {game.loadError ? (
          <>
            <Alert>{t('round.loadError')}</Alert>
            <Button variant="accent" onClick={game.restart}>
              {t('round.tryAgain')}
            </Button>
            <Button variant="ghost" onClick={() => void navigate(exitTo)}>
              {t('round.back')}
            </Button>
          </>
        ) : (
          <p className="text-lg text-texto-secundario">{t('round.loading')}</p>
        )}
      </main>
    );
  }

  // the game of the part; a review part mixes games, and other parts bring an extra one now and then
  const part = parts[current] ?? substage;
  const partGame = part ? findSubstage(part)?.substage.game : undefined;
  const kindGame = gameOf(question);
  const extra = part !== undefined && findSubstage(part)?.substage.extraGames?.includes(kindGame);
  const bar = (
    <RoundBar
      title={gameName(t, partGame && partGame !== 'mixed' && !extra ? partGame : kindGame)}
      results={game.results}
      current={current}
      total={round?.questions.length ?? 0}
      onExit={exit}
    />
  );
  const errorLine = game.gradeError && (
    <p role="alert" className="mt-3 text-center text-base leading-6 font-semibold text-texto">
      {t('round.gradeError')}
    </p>
  );
  const dialog = exitOpen && (
    <ExitDialog answered={game.graded.length} onStay={() => setExitOpen(false)} onLeave={() => void navigate(exitTo)} />
  );
  const shared = { game, part, paused: exitOpen, errorLine, frame: { bar, note, stageLabel, dialog } };
  if (question.kind === 'find') return <FindView question={question} {...shared} />;
  // T1 v2.0 (X2): two options chosen together
  if (question.kind === 'listen' && question.choose)
    return <ChangesView key={current} question={question} {...shared} />;
  if (question.kind === 'listen') return <ListenView question={question} {...shared} />;
  if (question.kind === 'spot') return <SpotView question={question} {...shared} />;
  if (question.kind === 'stemSpot') return <StemSpotView question={question} {...shared} />;
  if (question.kind === 'sameNote') return <SameNoteView question={question} {...shared} />;
  if (question.kind === 'place') return <PlaceView question={question} {...shared} />;
  if (question.kind === 'pairs') return <PairsView question={question} {...shared} />;
  if (question.kind === 'sequence') return <SequenceView question={question} {...shared} />;
  if (question.kind === 'keySequence') return <KeySequenceView question={question} {...shared} />;
  if (question.kind === 'statement') return <StatementView question={question} {...shared} />;
  if (question.kind === 'soundSequence') return <SoundSequenceView key={current} question={question} {...shared} />;
  return <LightningView question={question} {...shared} />;
}
