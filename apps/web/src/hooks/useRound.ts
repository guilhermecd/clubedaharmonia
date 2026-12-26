import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '../api/http';
import type { QuestionResult } from '../components/molecules';
import { pendingAnswers } from './pending-answers';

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

/** A round as the API keeps it: its questions and the answers it recorded. */
export interface RoundSnapshot<Q, A, R extends GradeResult> {
  sessionId: string;
  questions: Q[];
  answers: Graded<A, R>[];
  /** closed: it takes no more answers (counts as abandoned). */
  status: 'open' | 'finished' | 'closed';
}

/** How a game talks to the API: open a round, send one answer, take an interrupted round up again. */
export interface RoundSource<Q, A, R extends GradeResult> {
  open: () => Promise<{ sessionId: string; questions: Q[] }>;
  /** `signal` aborts the request when the API takes too long (`ANSWER_TIMEOUT_MS`). */
  submit: (input: {
    sessionId: string;
    position: number;
    answer: A;
    timeMs: number;
    signal: AbortSignal;
  }) => Promise<R>;
  /** The interrupted round of this flow the API can take up again, or null. */
  resume?: (() => Promise<RoundSnapshot<Q, A, R> | null>) | undefined;
  /** The round as the API keeps it now (after an answer it refused: another tab, a lost grade). */
  reload?: (sessionId: string) => Promise<RoundSnapshot<Q, A, R>>;
  /** False: an interrupted round is always continued, never started over (Desafio do dia, 1 try). */
  canStartOver?: boolean;
}

/**
 * Why an answer is not confirmed: no connection, the API could not take it now, or no reply in
 * `ANSWER_TIMEOUT_MS` (the API may have it already: it goes again, and the API answers it again).
 */
export type SendProblem = 'offline' | 'server' | 'timeout';

/** An answer not confirmed by the API: it is sent again, never counted until the API grades it. */
export interface Unsent<A> {
  answer: A;
  timeMs: number;
  problem: SendProblem;
}

/** Waits before sending an unconfirmed answer again on its own (then only by the button or when online). */
const RETRY_DELAYS_MS = [2000, 5000, 10000];

/**
 * How long an answer on its way goes without a word: most are graded before this (about 0.4 s
 * from Brazil to the API), and a message that flashes for a moment would only distract.
 */
export const CHECKING_AFTER_MS = 800;
/** From here on, the wait is long enough to say so again ("Ainda conferindo…"). */
export const STILL_CHECKING_AFTER_MS = 3000;
/**
 * A request with no reply by now is given up (a stalled phone connection never ends on its own):
 * the answer waits on the device and goes again, and the API, which may have recorded it, gives
 * the same grade without recording it twice. Far above a slow reply, so a round's last answer,
 * which also moves the trail, is almost never sent twice (a repeat does not bring the trail outcome).
 */
export const ANSWER_TIMEOUT_MS = 15000;

/** How long the answer on its way has waited: nothing to say yet, `checking`, or `stillChecking`. */
export type SendWait = 'checking' | 'stillChecking';

/**
 * State of a round shared by every game: on mount it takes up the interrupted round of the flow
 * (the API keeps it: the same questions, the answers recorded) or opens a new one; sends each
 * answer to the API (which grades it), keeps the grades, moves to the next question and knows
 * when the round is over. An answer that did not reach the API waits on the device and goes
 * again (on its own, when the connection comes back, or by the button); one the API refuses
 * because it already has that question makes the round be read again from the API, which is
 * never overwritten by the device. The game page only draws the question and the answers.
 */
export function useRound<Q, A, R extends GradeResult>(source: RoundSource<Q, A, R>) {
  const [round, setRound] = useState<{ sessionId: string; questions: Q[] } | null>(null);
  const [loadError, setLoadError] = useState(false);
  // a part played in content 1.0 waits for the move of its progress to 2.0 (409 from the API)
  const [loadConflict, setLoadConflict] = useState(false);
  // an interrupted round with answers: continue it or start over, the student chooses
  const [offer, setOffer] = useState<RoundSnapshot<Q, A, R> | undefined>();
  const [closed, setClosed] = useState(false);
  const [current, setCurrent] = useState(0);
  const [graded, setGraded] = useState<Graded<A, R>[]>([]);
  // the answer on its way to the API (one request at a time), with a number for each sending
  const [pending, setPending] = useState<{ answer: A; id: number } | undefined>(undefined);
  // how long the sending of that number has waited
  const [slow, setSlow] = useState<{ id: number; wait: SendWait } | undefined>();
  const sends = useRef(0);
  const [unsent, setUnsent] = useState<Unsent<A> | undefined>();
  const [refused, setRefused] = useState(false);
  const [finished, setFinished] = useState(false);
  // time on the question, from when it shows until the answer
  const shownAt = useRef(0);
  const retries = useRef(0);
  // the source may be a new object each render; the latest one is used when called
  const sourceRef = useRef(source);
  useEffect(() => {
    sourceRef.current = source;
  });

  const failLoad = useCallback((error: unknown) => {
    setLoadConflict(error instanceof ApiError && error.status === 409 && /waiting for the move/.test(error.message));
    setLoadError(true);
  }, []);

  // set below, once `adopt` exists: a refused answer reads the round again from the API
  const reloadRef = useRef<(sessionId: string) => Promise<void>>(async () => undefined);

  /**
   * Sends an answer to the question at `position`; the device keeps it until the API confirms it.
   * The answer stays on the screen, closed, until the API grades it: an answer not confirmed goes
   * again as it is, never replaced by another one (the API may have it already).
   */
  const send = useCallback((sessionId: string, position: number, value: A, timeMs: number) => {
    const id = ++sends.current;
    setPending({ answer: value, id });
    setUnsent(undefined);
    setRefused(false);
    pendingAnswers.save(sessionId, { position, answer: value, timeMs });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), ANSWER_TIMEOUT_MS);
    sourceRef.current.submit({ sessionId, position, answer: value, timeMs, signal: controller.signal }).then(
      (result) => {
        window.clearTimeout(timeout);
        pendingAnswers.clear(sessionId);
        retries.current = 0;
        setPending(undefined);
        setGraded((previous) => (previous.length === position ? [...previous, { answer: value, result }] : previous));
      },
      (error: unknown) => {
        window.clearTimeout(timeout);
        if (error instanceof ApiError && error.status === 409) {
          // the API has this question already (another tab, another device) or the round closed:
          // what it keeps is what counts; the answer stays closed until the round is read again
          pendingAnswers.clear(sessionId);
          void reloadRef.current(sessionId);
        } else if (error instanceof ApiError && error.status < 500 && error.status !== 408 && error.status !== 429) {
          // refused (a login that expired, an answer that does not fit): a calm message, no retry;
          // the answers open again, to try once more
          setPending(undefined);
          pendingAnswers.clear(sessionId);
          setRefused(true);
        } else {
          setPending(undefined);
          const problem = controller.signal.aborted ? 'timeout' : error instanceof ApiError ? 'server' : 'offline';
          setUnsent({ answer: value, timeMs, problem });
        }
      },
    );
  }, []);

  // say how long the answer on its way has waited; each sending counts from its own start
  const sendingId = pending?.id;
  useEffect(() => {
    if (sendingId === undefined) return;
    const timers = [
      window.setTimeout(() => setSlow({ id: sendingId, wait: 'checking' }), CHECKING_AFTER_MS),
      window.setTimeout(() => setSlow({ id: sendingId, wait: 'stillChecking' }), STILL_CHECKING_AFTER_MS),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [sendingId]);

  /** Shows a round as the API keeps it, from its next question; the answer kept on the device goes now. */
  const adopt = useCallback(
    (snapshot: RoundSnapshot<Q, A, R>) => {
      const answered = snapshot.answers.length;
      setRound({ sessionId: snapshot.sessionId, questions: snapshot.questions });
      setGraded(snapshot.answers);
      setPending(undefined);
      setUnsent(undefined);
      setOffer(undefined);
      shownAt.current = performance.now();
      if (snapshot.status === 'finished') {
        pendingAnswers.clear(snapshot.sessionId);
        setCurrent(Math.max(0, answered - 1));
        setFinished(true);
        return;
      }
      if (snapshot.status === 'closed') {
        pendingAnswers.clear(snapshot.sessionId);
        setClosed(true);
        return;
      }
      setCurrent(answered);
      const kept = pendingAnswers.load(snapshot.sessionId);
      if (kept && kept.position === answered) send(snapshot.sessionId, kept.position, kept.answer as A, kept.timeMs);
      else if (kept) pendingAnswers.clear(snapshot.sessionId);
    },
    [send],
  );

  useEffect(() => {
    reloadRef.current = async (sessionId: string) => {
      const reload = sourceRef.current.reload;
      if (!reload) {
        setPending(undefined);
        setRefused(true);
        return;
      }
      try {
        adopt(await reload(sessionId));
      } catch {
        setPending(undefined);
        setRefused(true);
      }
    };
  }, [adopt]);

  const openNew = useCallback(() => {
    sourceRef.current.open().then((opened) => adopt({ ...opened, answers: [], status: 'open' }), failLoad);
  }, [adopt, failLoad]);

  // only asynchronous state changes here, so it can run from an effect
  const load = useCallback(() => {
    const { resume, canStartOver = true } = sourceRef.current;
    if (!resume) {
      openNew();
      return;
    }
    resume().then((resumed) => {
      if (!resumed || resumed.status !== 'open') openNew();
      // nothing answered yet: the same round goes on without asking (never drawn anew)
      else if (resumed.answers.length > 0 && canStartOver) setOffer(resumed);
      else adopt(resumed);
    }, failLoad);
  }, [adopt, failLoad, openNew]);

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
    setClosed(false);
    setCurrent(0);
    setGraded([]);
    setPending(undefined);
    setUnsent(undefined);
    setRefused(false);
    setFinished(false);
    load();
  }, [load]);

  /** Takes the interrupted round up again, from its next question. */
  const continueRound = useCallback(() => {
    if (offer) adopt(offer);
  }, [offer, adopt]);

  /** Leaves the interrupted round as it is (it counts as abandoned) and opens a new one. */
  const startOver = useCallback(() => {
    if (offer) pendingAnswers.clear(offer.sessionId);
    setOffer(undefined);
    openNew();
  }, [offer, openNew]);

  const question = round?.questions[current];
  const grade = graded[current];
  const isPending = pending !== undefined;
  // the answer given and not graded yet: on its way, or waiting to go again
  const given = pending?.answer ?? unsent?.answer;

  /** Sends an answer to the question on screen; ignored while one is being graded. */
  const answer = useCallback(
    (value: A) => {
      if (!round || !question || grade || given !== undefined || closed) return;
      send(round.sessionId, current, value, Math.round(performance.now() - shownAt.current));
    },
    [round, question, grade, given, closed, current, send],
  );

  /** Sends the unconfirmed answer again. */
  const retry = useCallback(() => {
    if (round && unsent && !isPending) send(round.sessionId, current, unsent.answer, unsent.timeMs);
  }, [round, unsent, isPending, current, send]);

  // an answer that did not arrive goes again on its own: a few times, and when the connection is back
  useEffect(() => {
    if (!unsent) return;
    const delay = RETRY_DELAYS_MS[retries.current];
    const timer =
      delay === undefined
        ? undefined
        : window.setTimeout(() => {
            retries.current++;
            retry();
          }, delay);
    const online = () => retry();
    window.addEventListener('online', online);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('online', online);
    };
  }, [unsent, retry]);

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
    /** An interrupted round with answers: `continueRound` or `startOver`. */
    offer: offer ? { answered: offer.answers.length, total: offer.questions.length } : undefined,
    continueRound,
    startOver,
    /** The round can take no more answers (a stage closed, another day, another class). */
    closed,
    current,
    question,
    /** Grade of the question on screen, once answered. */
    grade,
    graded,
    results,
    correctCount: graded.filter((g) => g.result.isCorrect).length,
    /**
     * The answer given and not graded yet (on its way, or waiting to go again): it stays shown and
     * the answers stay closed. Never a grade.
     */
    pending: given,
    /** True while the answer is on its way to the API (not while it waits to go again). */
    sending: isPending,
    /** The answer on its way has waited long enough to say so; undefined before (and when it is not on its way). */
    wait: pending && slow?.id === pending.id ? slow.wait : undefined,
    /** The answer on screen did not reach the API yet: it goes again (`retry`, on its own, online). */
    unsent,
    /** The API could not take the answer (not the connection): try once more. */
    gradeError: refused,
    finished,
    /** Grade of the last answer of the round (it carries the trail outcome). */
    lastResult: finished ? graded[graded.length - 1]?.result : undefined,
    answer,
    retry,
    next,
    restart,
  };
}
