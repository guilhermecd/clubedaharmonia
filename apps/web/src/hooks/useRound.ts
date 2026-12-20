import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '../api/http';
import type { QuestionResult } from '../components/molecules';

/** What the API says about one answer. */
export interface GradeResult {
  isCorrect: boolean;
  /** ✓, ~ or ✗; without it, `isCorrect` decides between ✓ and ✗. */
  result?: string;
  finished: boolean;
}

/** One answer and its grade. */
export interface Graded<A, R extends GradeResult> {
  answer: A;
  result: R;
}

/** How a game talks to the API: open a round, send one answer. */
export interface RoundSource<Q, A, R extends GradeResult> {
  open: () => Promise<{ sessionId: string; questions: Q[] }>;
  submit: (input: { sessionId: string; position: number; answer: A; timeMs: number }) => Promise<R>;
}

/**
 * State of a round shared by every game: opens the round on mount, sends each answer
 * to the API (which grades it), keeps the grades, moves to the next question and
 * knows when the round is over. The game page only draws the question and the answers.
 */
export function useRound<Q, A, R extends GradeResult>(source: RoundSource<Q, A, R>) {
  const [round, setRound] = useState<{ sessionId: string; questions: Q[] } | null>(null);
  const [loadError, setLoadError] = useState(false);
  // a part played in content 1.0 waits for the move of its progress to 2.0 (409 from the API)
  const [loadConflict, setLoadConflict] = useState(false);
  const [current, setCurrent] = useState(0);
  const [graded, setGraded] = useState<Graded<A, R>[]>([]);
  const [pending, setPending] = useState<A | undefined>(undefined);
  const [gradeError, setGradeError] = useState(false);
  const [finished, setFinished] = useState(false);
  // time on the question, from when it shows until the answer
  const shownAt = useRef(0);
  // the source may be a new object each render; the latest one is used when called
  const sourceRef = useRef(source);
  useEffect(() => {
    sourceRef.current = source;
  });

  // only asynchronous state changes here, so it can run from an effect
  const load = useCallback(() => {
    sourceRef.current.open().then(
      (opened) => {
        shownAt.current = performance.now();
        setRound(opened);
      },
      (error: unknown) => {
        setLoadConflict(
          error instanceof ApiError && error.status === 409 && /waiting for the move/.test(error.message),
        );
        setLoadError(true);
      },
    );
  }, []);

  // open once on mount: React's development mode runs effects twice, and each run would
  // record a round in the API (the extra one would stay abandoned)
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    load();
  }, [load]);

  /** Starts a new round from scratch. */
  const restart = useCallback(() => {
    setRound(null);
    setLoadError(false);
    setCurrent(0);
    setGraded([]);
    setPending(undefined);
    setGradeError(false);
    setFinished(false);
    load();
  }, [load]);

  const question = round?.questions[current];
  const grade = graded[current];
  const isPending = pending !== undefined;

  /** Sends an answer to the question on screen; ignored while one is being graded. */
  const answer = useCallback(
    (value: A) => {
      if (!round || !question || grade || isPending) return;
      setPending(value);
      setGradeError(false);
      sourceRef.current
        .submit({
          sessionId: round.sessionId,
          position: current,
          answer: value,
          timeMs: Math.round(performance.now() - shownAt.current),
        })
        .then(
          (result) => setGraded((previous) => [...previous, { answer: value, result }]),
          // no red: a calm message, and the answers open again to try once more
          () => setGradeError(true),
        )
        .finally(() => setPending(undefined));
    },
    [round, question, grade, isPending, current],
  );

  /** Goes to the next question, or ends the round after the last one. */
  const next = useCallback(() => {
    if (!round) return;
    if (current + 1 >= round.questions.length) {
      setFinished(true);
      return;
    }
    shownAt.current = performance.now();
    setCurrent(current + 1);
  }, [round, current]);

  const results = useMemo<QuestionResult[]>(
    () => graded.map((g) => (g.result.isCorrect ? 'correct' : g.result.result === 'partial' ? 'partial' : 'wrong')),
    [graded],
  );

  return {
    round,
    loadError,
    /** The load failed because the part waits for the move to content 2.0, not because of the network. */
    loadConflict,
    current,
    question,
    /** Grade of the question on screen, once answered. */
    grade,
    graded,
    results,
    correctCount: graded.filter((g) => g.result.isCorrect).length,
    pending,
    gradeError,
    finished,
    /** Grade of the last answer of the round (it carries the trail outcome). */
    lastResult: finished ? graded[graded.length - 1]?.result : undefined,
    answer,
    next,
    restart,
  };
}
