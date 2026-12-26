import {
  type TrailAnswer,
  type TrailQuestion,
  drawTrailRound,
  gradeAnswer,
  hasOptions,
  publicQuestion,
} from '@clube/games';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { ANSWER_TIMEOUT_MS, CHECKING_AFTER_MS, STILL_CHECKING_AFTER_MS } from '../hooks/useRound';
import { pendingAnswers } from '../hooks/pending-answers';
import { AVAILABILITY, RESUMABLE, renderAt } from '../testing/render';
import { AUTHORIZED_STAGES } from '@clube/games';

vi.mock('../audio/piano', () => ({
  playNote: vi.fn(async () => {}),
  playKey: vi.fn(async () => {}),
  preloadPiano: vi.fn(),
}));
vi.mock('../audio/sounds', () => ({
  isSoundOn: vi.fn(() => true),
  soundLength: vi.fn(() => 0),
  playSound: vi.fn(async () => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(async () => {}),
}));
vi.mock('../components/molecules/staff-drawing', () => ({ drawStaff: vi.fn(async () => {}), staffHeight: () => 84 }));

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };
const SESSION = '55555555-5555-4555-8555-555555555555';

/** A round whose first question is of the kind asked (the 2.0 mixes kinds in any order). */
function roundOf(substage: string, fits: (q: TrailQuestion) => boolean) {
  for (let seed = 1; seed < 3000; seed++) {
    const questions = drawTrailRound(substage, 1, seed);
    if (fits(questions[0]!)) return questions;
  }
  throw new Error(`${substage} draws no such question first`);
}

/** One request for an answer: the test says when (and how) the API replies. */
interface Held {
  body: Record<string, unknown>;
  reply: (status?: number, body?: unknown) => Promise<void>;
  fail: () => Promise<void>;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/**
 * The API of a trail round, with the answers held until the test lets them go: a slow reply is
 * a reply let go later, with no real wait (the round's clock is faked). A request given up by the
 * device (`signal`) fails like a real fetch.
 */
function slowApi(substage: string, questions: readonly TrailQuestion[]) {
  const held: Held[] = [];
  const grade = (body: Record<string, unknown>) => {
    const { position, timeMs: _time, ...answer } = body as { position: number; timeMs: number } & TrailAnswer;
    const graded = gradeAnswer(questions[position]!, answer as TrailAnswer);
    return { isCorrect: graded.result === 'correct', ...graded, finished: position === 9, correctCount: 0 };
  };
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const path = `${init?.method ?? 'GET'} ${new URL(url).pathname}`;
    if (path === AVAILABILITY) return json(200, { stages: [...AUTHORIZED_STAGES] });
    if (path.startsWith(RESUMABLE)) return json(200, { round: null });
    if (path === 'POST /trail/rounds')
      return json(200, {
        sessionId: SESSION,
        stage: substage.split('.')[0],
        substage,
        game: 'relampago',
        level: 1,
        levels: 2,
        questions: questions.map(publicQuestion),
      });
    if (path === `POST /games/sessions/${SESSION}/answers`) {
      const body = JSON.parse(String(init!.body)) as Record<string, unknown>;
      return new Promise<Response>((resolve, reject) => {
        init!.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        const settle = async (run: () => void) => {
          await act(async () => {
            run();
            await Promise.resolve();
          });
        };
        held.push({
          body,
          reply: (status = 200, answer = grade(body)) => settle(() => resolve(json(status, answer))),
          fail: () => settle(() => reject(new TypeError('Failed to fetch'))),
        });
      });
    }
    // the round as the API keeps it: another tab answered the first question
    if (path === `GET /games/sessions/${SESSION}`)
      return json(200, {
        sessionId: SESSION,
        flow: 'trail',
        status: 'open',
        level: 1,
        questions: questions.map((q) => ({ substage, question: publicQuestion(q) })),
        answers: [{ position: 0, answer: { optionIndex: 0 }, grade: { ...grade({ position: 0, optionIndex: 0 }) } }],
      });
    return json(404, { message: `no fake route for ${path}` });
  });
  return held;
}

const STAFF = (q: TrailQuestion) => q.kind === 'staff' && hasOptions(q) && !('confirm' in q && q.confirm);
const answers = () => screen.getByRole('region', { name: 'Respostas' });
const later = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const status = () => document.querySelector('[data-send-status]');

/** The first question on screen, with the round's clock faked from then on. */
async function firstQuestion(substage = 'T3.4', fits = STAFF) {
  const questions = roundOf(substage, fits);
  const held = slowApi(substage, questions);
  renderAt(`/student/trail/part/${substage}/play`);
  await screen.findByText('1/10');
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const q = questions[0]!;
  if (!hasOptions(q)) throw new Error('a question with options');
  const buttons = within(answers()).getAllByRole('button');
  return { held, right: buttons[q.correctIndex]!, other: buttons[(q.correctIndex + 1) % q.options.length]! };
}

describe('an answer on its way (Fase 9.1)', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('a quick reply: the answer chosen stays marked, nothing is said, and the feedback comes at once', async () => {
    const { held, right } = await firstQuestion();
    fireEvent.click(right);
    // at once: the answer chosen is marked and the answers are busy; no grade, no color of right or wrong
    expect(right).toHaveAttribute('data-state', 'pending');
    expect(answers()).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await later(CHECKING_AFTER_MS - 100);
    expect(status()).toBeNull();
    await held[0]!.reply();
    expect(screen.getByRole('status')).toHaveAttribute('data-result', 'correct');
    expect(status()).toBeNull();
    expect(answers()).not.toHaveAttribute('aria-busy');
    // the band of the sending never came, not even after its time
    await later(STILL_CHECKING_AFTER_MS);
    expect(status()).toBeNull();
  });

  it('after 0.8 s "Conferindo sua resposta…", after 3 s "Ainda conferindo…", and the feedback as soon as the API replies', async () => {
    const { held, right, other } = await firstQuestion();
    fireEvent.click(right);
    await later(CHECKING_AFTER_MS - 1);
    expect(status()).toBeNull();
    await later(1);
    expect(status()).toHaveTextContent('Conferindo sua resposta…');
    // in the region screen readers follow, never as a grade
    expect(status()!.closest('[aria-live="polite"]')).not.toBeNull();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    // the other answers are closed: a second tap sends nothing
    fireEvent.click(other);
    fireEvent.click(right);
    expect(held).toHaveLength(1);
    await later(STILL_CHECKING_AFTER_MS - CHECKING_AFTER_MS);
    expect(status()).toHaveTextContent('Ainda conferindo sua resposta…');
    expect(right).toHaveAttribute('data-state', 'pending');
    await held[0]!.reply();
    expect(screen.getByRole('status')).toHaveAttribute('data-result', 'correct');
    expect(status()).toBeNull();
  });

  it('choosing before "Pronto" sends nothing and says nothing; "Pronto" sends once, and the wait is said', async () => {
    // T1 v2.0: a sound question is chosen, then sent with "Pronto"; the sounds play before the answers open
    const { held, right, other } = await firstQuestion(
      'T1.2',
      (q) => q.kind === 'listen' && q.confirm === true && !q.correctSet && !q.keyboard,
    );
    vi.useRealTimers();
    await vi.waitFor(() => expect(right).toBeEnabled(), { timeout: 5000 });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(other);
    fireEvent.click(right);
    await later(STILL_CHECKING_AFTER_MS);
    // a choice is not an answer: nothing went, nothing is being checked, the choice can still change
    expect(held).toHaveLength(0);
    expect(status()).toBeNull();
    expect(right).toHaveAttribute('data-state', 'selected');
    const ready = within(answers()).getByRole('button', { name: 'Pronto' });
    fireEvent.click(ready);
    fireEvent.click(ready);
    expect(held).toHaveLength(1);
    expect(right).toHaveAttribute('data-state', 'pending');
    expect(ready).toBeDisabled();
    await later(CHECKING_AFTER_MS);
    expect(status()).toHaveTextContent('Conferindo sua resposta…');
    await held[0]!.reply();
    expect(screen.getByRole('status')).toHaveAttribute('data-result', 'correct');
  });

  it('a wrong answer is never shown as wrong before the API says so', async () => {
    const { held, other } = await firstQuestion();
    fireEvent.click(other);
    await later(STILL_CHECKING_AFTER_MS);
    expect(other).toHaveAttribute('data-state', 'pending');
    expect(screen.queryByText(/✗|errad/i)).not.toBeInTheDocument();
    await held[0]!.reply();
    expect(screen.getByRole('status')).toHaveAttribute('data-result', 'wrong');
    expect(other).toHaveAttribute('data-state', 'wrong');
  });

  it('no reply in 15 s (the API graded it, the reply was lost): it goes again by itself, the same answer, graded once', async () => {
    const { held, right, other } = await firstQuestion();
    fireEvent.click(right);
    await later(ANSWER_TIMEOUT_MS);
    // never counted as a mistake: it says the answer is not confirmed yet, and keeps it on screen and on the device
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('A conexão está lenta e a resposta ainda não foi confirmada.');
    expect(within(alert).getByRole('button', { name: 'Tentar novamente' })).toBeEnabled();
    expect(right).toHaveAttribute('data-state', 'pending');
    expect(pendingAnswers.load(SESSION)).toMatchObject({ position: 0 });
    // another answer cannot replace it: the API may have this one already
    fireEvent.click(other);
    expect(held).toHaveLength(1);
    // the first try goes again by itself (2 s), with the same answer and the same time
    await later(2000);
    expect(held).toHaveLength(2);
    expect(held[1]!.body).toEqual(held[0]!.body);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await held[1]!.reply();
    expect(screen.getByRole('status')).toHaveAttribute('data-result', 'correct');
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
  });

  it('no connection: says so, keeps the answer, "Tentar novamente" sends it once while it is on its way', async () => {
    const { held, right } = await firstQuestion();
    fireEvent.click(right);
    await held[0]!.fail();
    const retry = within(screen.getByRole('alert')).getByRole('button', { name: 'Tentar novamente' });
    expect(screen.getByRole('alert')).toHaveTextContent('Sem conexão.');
    expect(right).toHaveAttribute('data-state', 'pending');
    fireEvent.click(retry);
    expect(held).toHaveLength(2);
    // on its way again: the band says it is being checked, not that it failed
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await later(CHECKING_AFTER_MS);
    expect(status()).toHaveTextContent('Conferindo sua resposta…');
    await held[1]!.reply();
    expect(screen.getByRole('status')).toHaveAttribute('data-result', 'correct');
  });

  it('the API refuses the answer (not the connection): a calm message, and the answers open again', async () => {
    const { held, right } = await firstQuestion();
    fireEvent.click(right);
    await held[0]!.reply(400, { message: 'this answer does not fit' });
    expect(screen.getByRole('alert')).toHaveTextContent('Não deu para conferir. Tente de novo.');
    expect(right).toHaveAttribute('data-state', 'idle');
    fireEvent.click(right);
    expect(held).toHaveLength(2);
  });

  it('the API already has the answer (409, another tab): nothing else goes, and the round is read again', async () => {
    const { held, right, other } = await firstQuestion();
    fireEvent.click(right);
    await held[0]!.reply(409, { message: 'this question was already answered' });
    // until the round is read again, nothing else goes
    fireEvent.click(other);
    expect(held).toHaveLength(1);
    vi.useRealTimers();
    expect(await screen.findByText('2/10')).toBeInTheDocument();
    expect(held).toHaveLength(1);
  });
});
