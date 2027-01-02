import {
  type PlaceQuestion,
  type TrailAnswer,
  type TrailQuestion,
  drawTrailRound,
  drawEvidencedRound,
  gradeAnswer,
  hasOptions,
  publicQuestion,
  rightAnswerOf,
} from '@clube/games';
import { ptBR } from '@clube/i18n';
import {
  type Accidental,
  type PitchedNote,
  effectivePitches,
  keyOfSymbols,
  midiOf,
  noteAtStep,
  parsePitchedNote,
  pitchedNote,
} from '@clube/theory';
import { playKey, playNote } from '../audio/piano';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { settings } from '../settings/settings';
import { OPEN_TRAIL, fakeApiRoutes, renderAt } from '../testing/render';

vi.mock('../audio/piano', () => ({
  playNote: vi.fn(async () => {}),
  playKey: vi.fn(async () => {}),
  preloadPiano: vi.fn(),
}));
const sounds = vi.hoisted(() => ({
  isSoundOn: vi.fn(() => true),
  soundLength: vi.fn(() => 0),
  playSound: vi.fn(async (_sound: unknown, _onEvent?: (event: number) => void) => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(),
  holdSounds: vi.fn(),
}));
vi.mock('../audio/sounds', () => sounds);
vi.mock('../components/molecules/staff-drawing', async (original) => ({
  ...(await original<object>()),
  drawStaff: vi.fn(async () => {}),
}));

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };
const SESSION = '33333333-3333-4333-8333-333333333333';
const ANSWERS = `POST /games/sessions/${SESSION}/answers`;

/** Fills each place with the sign and then the letter of a bank name, and taps "Pronto". */
async function spell(q: Extract<TrailQuestion, { kind: 'scaleSequence' }>, order: readonly number[]) {
  const user = userEvent.setup();
  const signs = await screen.findByRole('group', { name: ptBR.scale.sequence.signs });
  const letters = screen.getByRole('group', { name: ptBR.scale.sequence.letters });
  for (const i of order) {
    const card = q.bank[i]!;
    if (card.kind !== 'name') throw new Error('a bank of names');
    const { letter, accidental } = card.note.note;
    const sign =
      accidental > 0 ? ptBR.pitch.signs.sharp : accidental < 0 ? ptBR.pitch.signs.flat : ptBR.scale.sequence.noSign;
    await user.click(within(signs).getByRole('button', { name: sign }));
    await user.click(within(letters).getAllByRole('button')['CDEFGAB'.indexOf(letter)]!);
  }
  await user.click(screen.getByRole('button', { name: ptBR.sequence.ready }));
  const feedback = await screen.findByRole('status');
  await user.click(within(feedback).getByRole('button', { name: ptBR.round.listenNote }));
  return feedback;
}

/** Writes the note on a place with the arrows (and its sign first, when asked), then "Pronto". */
async function write(q: PlaceQuestion, at: number, sign?: string) {
  const user = userEvent.setup();
  await screen.findByRole('region', { name: 'Respostas' });
  if (sign) await user.click(screen.getByRole('button', { name: new RegExp(`^${sign}$`) }));
  const arrow = screen.getByRole('button', { name: at > q.start ? 'Subir a nota' : 'Descer a nota' });
  for (let i = 0; i < Math.abs(at - q.start); i++) await user.click(arrow);
  // a first move is needed before "Pronto": up and back down when the place is the start
  if (at === q.start) {
    await user.click(screen.getByRole('button', { name: at < q.maxStep ? 'Subir a nota' : 'Descer a nota' }));
    await user.click(screen.getByRole('button', { name: at < q.maxStep ? 'Descer a nota' : 'Subir a nota' }));
  }
  await user.click(screen.getByRole('button', { name: 'Pronto' }));
  return screen.findByRole('status');
}

/**
 * Fakes the API for one round: it grades with the shared rules, like the real one. The types of
 * a round come in any order: `fits` asks for a round that starts with the type of the test.
 */
function serve(
  substage: string,
  level: number,
  fits: (q: TrailQuestion) => boolean = () => true,
  draw: (substage: string, level: number, seed: number) => TrailQuestion[] = drawTrailRound,
) {
  let seed = 1;
  while (!fits(draw(substage, level, seed)[0]!)) {
    // a question the level does not draw fails the test instead of looping forever
    if (++seed > 3000) throw new Error(`${substage} level ${level} draws no question that fits`);
  }
  const questions = draw(substage, level, seed);
  const sent: unknown[] = [];
  fakeApiRoutes({
    'POST /trail/rounds': [
      200,
      {
        sessionId: SESSION,
        stage: 'T2',
        substage,
        game: 'find',
        level,
        levels: 3,
        questions: questions.map(publicQuestion),
      },
    ],
    [ANSWERS]: (body) => {
      sent.push(body);
      const { position, timeMs: _time, ...answer } = body as { position: number; timeMs: number } & TrailAnswer;
      const grade = gradeAnswer(questions[position]!, answer as TrailAnswer);
      return [200, { isCorrect: grade.result === 'correct', ...grade, finished: position === 9, correctCount: 0 }];
    },
  });
  return { questions, sent };
}

/** The 2.0 asks for "Pronto" after a choice on most questions (\`confirm\`): taps it when it is there. */
async function confirmIfAsked(user: ReturnType<typeof userEvent.setup>) {
  const ready = screen.queryByRole('button', { name: 'Pronto' });
  if (ready) await user.click(ready);
}
/** The answers open when every sound has played, with half a second between two of them. */
const SOUNDS_PLAYED = { timeout: 5000 };

const finds = (type: string) => (q: TrailQuestion) => q.kind === 'find' && q.prompt.type === type;
const asks = (ask: string) => (q: TrailQuestion) =>
  q.kind === 'listen' ? q.prompt === ask : (q.kind === 'staffText' || q.kind === 'keyChoice') && q.ask === ask;

describe('trail round on the keyboard', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
  });

  it('a black key on a note question is wrong: the 2.0 looks for natural notes, and the black keys have names too', async () => {
    serve('T2.3', 3, finds('note'));
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.3/play');
    await screen.findByRole('heading', { name: /^Toque o / });
    await user.click(screen.getByRole('button', { name: 'Tecla preta 1' }));
    await confirmIfAsked(user);
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'wrong');
    expect(feedback).toHaveTextContent('procure a nota natural nas teclas brancas. As pretas também têm nomes');
  });

  it('"Qual delas é o Mi?": two lit keys with 1 and 2 under them; the feedback says the key and the place', async () => {
    const { questions } = serve('T2.4', 3, asks('whichKey'));
    const q = questions[0] as Extract<TrailQuestion, { kind: 'keyChoice' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.4/play');
    expect(
      await screen.findByRole('heading', { name: /^Qual delas é o (Dó|Ré|Mi|Fá|Sol|Lá|Si)\?$/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /duas teclas acesas/ })).toHaveTextContent('12');
    await user.click(screen.getByRole('button', { name: `Tecla ${2 - q.correctIndex}` }));
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading')).toHaveTextContent(`Era a Tecla ${q.correctIndex + 1}.`);
    expect(feedback).toHaveTextContent(/ é a .*(grupo de 2|grupo de 3)\./);
  });

  it('T2.2: the key beside the Dó is never named; "Esta tecla é o Dó?" has Sim and Não', async () => {
    const { questions } = serve(
      'T2.2',
      1,
      (q) => finds('step')(q) && q.kind === 'find' && 'direction' in q.prompt && q.prompt.direction === 'up',
    );
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.2/play');
    expect(await screen.findByRole('heading', { name: 'Toque a branca logo depois do Dó' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tecla preta 1' }));
    await confirmIfAsked(user);
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent('procure a nota natural nas teclas brancas');
    expect(feedback).not.toHaveTextContent('Ré');
    expect(questions[0]!.kind).toBe('find');
    cleanup();

    serve('T2.2', 1, asks('isKey'));
    renderAt('/student/trail/part/T2.2/play');
    expect(await screen.findByRole('heading', { name: 'Esta tecla é o Dó?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sim' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Não' })).toBeInTheDocument();
  });
});

/** The words of a sentence of CC (`shaker.b`). */
const sentenceOf = (id: string) => {
  const [pair, side] = id.split('.') as [keyof typeof ptBR.statements, 'a' | 'b'];
  return ptBR.statements[pair][side];
};

describe('T1 v2.0', () => {
  const v2 = (substage: string, level: number, seed: number) =>
    drawEvidencedRound(substage, level, seed).map((d) => d.question);
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    sounds.playSound.mockClear();
    sounds.isSoundOn.mockImplementation(() => true);
  });

  it('a tap chooses and "Pronto" sends; the choice can change before it', async () => {
    const { questions, sent } = serve('T1.2', 1, (q) => q.kind === 'listen', v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2/play');
    const answers = await screen.findByRole('region', { name: 'Respostas' });
    const ready = within(answers).getByRole('button', { name: 'Pronto' });
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(2));
    const options = within(answers).getAllByRole('button', { name: /^Som [12]$/ });
    await vi.waitFor(() => expect(options[0]).toBeEnabled(), SOUNDS_PLAYED);
    expect(ready).toBeDisabled();
    await user.click(options[1 - q.correctIndex]!);
    expect(options[1 - q.correctIndex]).toHaveAttribute('aria-pressed', 'true');
    expect(sent).toEqual([]);
    await user.click(options[q.correctIndex]!);
    expect(options[1 - q.correctIndex]).not.toHaveAttribute('aria-pressed');
    await user.click(ready);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
    expect(sent).toHaveLength(1);
  });

  it('the sound turned off while it plays is not heard: the answers wait, with no penalty', async () => {
    serve('T1.2', 1, (q) => q.kind === 'listen', v2);
    const user = userEvent.setup();
    // the sound goes off while the first sound plays
    sounds.playSound.mockImplementationOnce(async () => {
      sounds.isSoundOn.mockImplementation(() => false);
      settings.change({ soundOn: false });
    });
    renderAt('/student/trail/part/T1.2/play');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('O som está desligado. Ligue o som para ouvir e responder.');
    const answers = screen.getByRole('region', { name: 'Respostas' });
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(2));
    for (const option of within(answers).getAllByRole('button', { name: /^Som [12]$/ })) expect(option).toBeDisabled();
    sounds.isSoundOn.mockImplementation(() => true);
    await user.click(within(alert).getByRole('button', { name: 'Ligar o som' }));
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(4));
    await vi.waitFor(() => expect(within(answers).getAllByRole('button', { name: /^Som [12]$/ })[0]).toBeEnabled());
  });

  it('T1.4: no length is shown before the answer; after it, each sound with its bar', async () => {
    const { questions } = serve('T1.4', 1, (q) => q.kind === 'listen', v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.4/play');
    const answers = await screen.findByRole('region', { name: 'Respostas' });
    const options = within(answers).getAllByRole('button', { name: /^(Som [12]|Durou (menos|mais))$/ });
    await vi.waitFor(() => expect(options[0]).toBeEnabled(), SOUNDS_PLAYED);
    expect(screen.queryByRole('list', { name: 'Quanto durou cada som' })).not.toBeInTheDocument();
    expect(document.querySelector('svg[role="img"][aria-label^="Barras"]')).toBeNull();
    await user.click(options[q.correctIndex]!);
    await user.click(within(answers).getByRole('button', { name: 'Pronto' }));
    await screen.findByRole('status');
    const lengths = screen.getByRole('list', { name: 'Quanto durou cada som' });
    expect(
      within(lengths)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Som 1', 'Som 2']);
  });

  it('TD: two drawings of bars said in words, the one heard and its opposite', async () => {
    const { questions } = serve('T1.4', 2, (q) => q.kind === 'listen' && q.prompt === 't1LengthBars', v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    renderAt('/student/trail/part/T1.4/play');
    expect(
      await screen.findByRole('heading', { name: 'Qual desenho combina com a duração dos sons?' }),
    ).toBeInTheDocument();
    const answers = screen.getByRole('region', { name: 'Respostas' });
    // drawings, not words: the words are only what a screen reader says
    expect(within(answers).getByRole('img', { name: 'Barras: curta, longa' })).toBeInTheDocument();
    expect(within(answers).getByRole('img', { name: 'Barras: longa, curta' })).toBeInTheDocument();
    expect(q.options[0]!.kind).toBe('bars');
  });

  it('BR: the reference first, then Som 1 and Som 2; the answer is about the two after it', async () => {
    const { questions, sent } = serve('T1.6', 1, (q) => q.kind === 'listen' && q.prompt === 't1SameAsReference', v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.6/play');
    expect(await screen.findByRole('button', { name: 'Ouvir a referência' })).toHaveTextContent('Referência');
    expect(screen.getByRole('button', { name: 'Ouvir o Som 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ouvir o Som 2' })).toBeInTheDocument();
    const answers = screen.getByRole('region', { name: 'Respostas' });
    const options = within(answers).getAllByRole('button', { name: /^Som [12]$/ });
    await vi.waitFor(() => expect(options[0]).toBeEnabled(), SOUNDS_PLAYED);
    await user.click(options[q.correctIndex]!);
    await user.click(within(answers).getByRole('button', { name: 'Pronto' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent(`o Som ${q.correctIndex + 1} é`);
    expect(feedback).toHaveTextContent('como a referência');
    expect(sent).toEqual([expect.objectContaining({ optionIndex: q.correctIndex })]);
  });

  it('BC: the question names the instrument ("feito pelo violão")', async () => {
    const { questions } = serve('T1.6', 2, (q) => q.kind === 'listen' && q.prompt === 't1MadeBy', v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const by = { piano: 'pelo piano', flute: 'pela flauta', guitar: 'pelo violão', violin: 'pelo violino' }[
      q.instrument as 'piano'
    ];
    renderAt('/student/trail/part/T1.6/play');
    expect(await screen.findByRole('heading', { name: `Qual dos dois sons foi feito ${by}?` })).toBeInTheDocument();
  });

  it('X2: exactly two are chosen (a third replaces the first), "Pronto" sends them; one right is ~ 1 de 2', async () => {
    const { questions, sent } = serve('T1.7', 3, (q) => q.kind === 'listen' && Boolean(q.choose), v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.7/play');
    expect(await screen.findByRole('heading', { name: 'Quais duas características mudaram?' })).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Escolha duas e toque em Pronto.' });
    const keys = within(group).getAllByRole('button');
    expect(keys.map((k) => k.textContent)).toEqual(['Altura', 'Duração', 'Intensidade']);
    const ready = screen.getByRole('button', { name: 'Pronto' });
    await vi.waitFor(() => expect(screen.queryByText('Ouça até o fim para responder.')).toBeNull(), SOUNDS_PLAYED);
    const out = [0, 1, 2].find((i) => !q.correctSet!.includes(i))!;
    const first = q.correctSet![0]!;
    await user.click(keys[q.correctSet![1]!]!);
    expect(ready).toBeDisabled();
    await user.click(keys[out]!);
    // a third replaces the first chosen
    await user.click(keys[first]!);
    expect(keys[q.correctSet![1]!]).not.toHaveAttribute('aria-pressed', 'true');
    await user.click(ready);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'Quase!' })).toBeInTheDocument();
    expect(feedback).toHaveTextContent('Você acertou 1 de 2.');
    expect(sent).toEqual([expect.objectContaining({ optionIndexes: [out, first] })]);
  });

  it('DO: an arrow for each move, reusable; one move right is ~ with x of n', async () => {
    const { questions, sent } = serve('T1.3', 4, (q) => q.kind === 'soundSequence', v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'soundSequence' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.3/play');
    expect(
      await screen.findByRole('heading', { name: 'Monte o caminho de cada som até o próximo.' }),
    ).toBeInTheDocument();
    const arrows = screen.getByRole('group', { name: 'Setas para escolher' });
    const ready = screen.getByRole('button', { name: 'Pronto' });
    // the places open once the melody has played
    await vi.waitFor(() => expect(within(arrows).getAllByRole('button')[0]).toBeEnabled());
    const order = q.answer.map((a, i) => (i === 0 ? a : (a + 1) % 3));
    for (const item of order) await user.click(within(arrows).getAllByRole('button')[item]!);
    await user.click(ready);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'Quase!' })).toBeInTheDocument();
    expect(feedback).toHaveTextContent(`Você acertou 1 de ${q.places} movimentos.`);
    expect(sent).toEqual([expect.objectContaining({ order })]);
  });

  it('CC: two sentences, no sound; the feedback says the right one again', async () => {
    const { questions } = serve('T1.1', 1, (q) => q.kind === 'statement', v2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'statement' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.1/play');
    expect(await screen.findByRole('heading', { name: 'Qual frase está certa sobre os sons?' })).toBeInTheDocument();
    const answers = screen.getByRole('region', { name: 'Respostas' });
    expect(within(answers).getAllByRole('button')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /Ouvir/ })).toBeNull();
    await user.click(within(answers).getAllByRole('button')[1 - q.correctIndex]!);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'A frase certa é a outra.' })).toBeInTheDocument();
    expect(feedback).toHaveTextContent(sentenceOf(q.options[q.correctIndex]!));
    expect(sounds.playSound).not.toHaveBeenCalled();
  });
});

describe('T3: the staff', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    sounds.playSound.mockClear();
  });

  /** Opens a round and answers its first question, right or wrong, with the number keys. */
  async function answerFirst(substage: string, level: number, right: boolean, fits?: (q: TrailQuestion) => boolean) {
    const { questions } = serve(substage, level, fits);
    const q = questions[0]!;
    const user = userEvent.setup();
    renderAt(`/student/trail/part/${substage}/play`);
    await screen.findByRole('region', { name: 'Respostas' });
    if (hasOptions(q)) {
      await user.keyboard(String((right ? q.correctIndex : (q.correctIndex + 1) % q.options.length) + 1));
    }
    return { q, user };
  }

  it('T3.1: words over a staff without a clef', async () => {
    const { q } = await answerFirst('T3.1', 1, false, asks('whichLine'));
    if (q.kind !== 'staffText') throw new Error('staffText');
    expect(screen.getByRole('heading', { name: 'Em que linha está a nota?' })).toBeInTheDocument();
    const feedback = await screen.findByRole('status');
    const number = q.options[q.correctIndex]!.slice(-1);
    expect(within(feedback).getByRole('heading')).toHaveTextContent(`${number}ª linha`);
    expect(feedback).toHaveAttribute('data-result', 'wrong');
  });

  it('T3.2: after the answer the two notes sound in order', async () => {
    await answerFirst('T3.2', 1, true, asks('lower'));
    expect(await screen.findByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
    const sound = sounds.playSound.mock.calls[0]![0] as { events: unknown[] };
    expect(sound.events).toHaveLength(2);
  });

  it('two notes on the staff: "Qual está…?", "Qual delas é…?", "Toque a nota mais aguda"', async () => {
    const at = await answerFirst('T3.1', 1, false, asks('noteAt'));
    expect(screen.getByRole('heading', { name: /^Qual está na \dª linha\?$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Nota 1/ })).toBeInTheDocument();
    if (at.q.kind !== 'staffText') throw new Error('staffText');
    expect(await screen.findByRole('heading', { name: `Era a Nota ${at.q.correctIndex + 1}.` })).toBeInTheDocument();
    cleanup();

    await answerFirst('T3.3', 1, true, asks('whichNote'));
    expect(screen.getByRole('heading', { name: 'Qual delas é o Sol?' })).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('O Sol fica na 2ª linha, onde a clave começa.');
    cleanup();

    await answerFirst('T3.2', 1, true, asks('compare'));
    expect(
      screen.getByRole('heading', { name: 'A Nota 2 é mais grave ou mais aguda que a Nota 1?' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent(/A Nota 2 está mais (alta|baixa)/);
    cleanup();

    const higher = (q: TrailQuestion) =>
      q.kind === 'find' && q.prompt.type === 'staffPair' && q.prompt.direction === 'up';
    const { q, user } = await answerFirst('T3.6', 1, false, higher);
    if (q.kind !== 'find') throw new Error('find');
    expect(screen.getByRole('heading', { name: 'Toque a nota mais aguda' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Duas notas na pauta, a Nota 1 e a Nota 2' })).toBeInTheDocument();
    const right = screen
      .getAllByRole('button', { name: /^Tecla branca/ })
      .find((k) => k.dataset.midi === String(q.targets[0]))!;
    await user.click(right);
    await confirmIfAsked(user);
    expect(await screen.findByRole('heading', { name: /^Isso! É o / })).toBeInTheDocument();
  });

  it('T3.6: a wrong key shows the note asked and the note tapped; a black key only says so', async () => {
    const { q, user } = await answerFirst('T3.6', 1, false, finds('staff'));
    if (q.kind !== 'find' || q.prompt.type !== 'staff') throw new Error('find on the staff');
    const keys = screen.getByRole('region', { name: 'Respostas' });
    const other = within(keys)
      .getAllByRole('button', { name: /^Tecla branca/ })
      .find((k) => k.dataset.midi !== String(q.targets[0]))!;
    await user.click(other);
    await confirmIfAsked(user);
    expect(
      await screen.findByRole('img', { name: 'Na pauta, a nota pedida e a nota que você tocou' }),
    ).toBeInTheDocument();
    cleanup();

    const again = await answerFirst('T3.6', 1, false, finds('staff'));
    await again.user.click(screen.getByRole('button', { name: 'Tecla preta 1' }));
    await confirmIfAsked(again.user);
    expect(await screen.findByRole('status')).toHaveTextContent('Você tocou uma tecla preta');
    expect(
      screen.queryByRole('img', { name: 'Na pauta, a nota pedida e a nota que você tocou' }),
    ).not.toBeInTheDocument();
  });

  it('T3.7: two staves to choose from, told apart without the note names', async () => {
    const { questions } = serve('T3.7', 1);
    const q = questions[0]!;
    if (q.kind !== 'listen') throw new Error('listen');
    const user = userEvent.setup();
    renderAt('/student/trail/part/T3.7/play');
    const answers = await screen.findByRole('region', { name: 'Respostas' });
    const buttons = within(answers).getAllByRole('button');
    expect(buttons).toHaveLength(2);
    for (const b of buttons) expect(b).not.toHaveAccessibleName(/Dó|Ré|Mi|Fá|Sol|Lá|Si/);
    await user.click(buttons[q.correctIndex]!);
    expect(await screen.findByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
  });

  it('T4.1 "Qual é a clave?": two clefs to choose from; the feedback names the place in both', async () => {
    const { q } = await answerFirst('T4.1', 1, false, asks('whichClef'));
    if (q.kind !== 'staffText') throw new Error('staffText');
    expect(screen.getByRole('heading', { name: 'Qual é a clave?' })).toBeInTheDocument();
    const feedback = await screen.findByRole('status');
    expect(screen.getByText('No computador, as teclas 1 e 2 também respondem.')).toBeInTheDocument();
    const right = q.options[q.correctIndex] === 'bass' ? 'clave de fá' : 'clave de sol';
    expect(within(feedback).getByRole('heading')).toHaveTextContent(`Era a ${right}.`);
    expect(feedback).toHaveTextContent(`na ${right}. Na clave de`);
    expect(screen.getByRole('button', { name: /Clave de sol/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Clave de fá/ })).toBeInTheDocument();
  });

  it.each([true, false])(
    'T4.2 Ache o erro (right: %s): the wrong card shows its right name, the 4 notes sound',
    async (right) => {
      const { q } = await answerFirst('T4.2', 1, right, (first) => first.kind === 'spot');
      if (q.kind !== 'spot') throw new Error('spot');
      const name = (letter: string) => ({ C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' })[letter]!;
      const card = q.options[q.correctIndex]!;
      expect(screen.getByRole('heading', { name: 'Qual está com o nome errado?' })).toBeInTheDocument();
      const feedback = await screen.findByRole('status');
      expect(feedback).toHaveAttribute('data-result', right ? 'correct' : 'wrong');
      expect(feedback).toHaveTextContent(
        right
          ? `Aqui está escrito ${name(card.letter)}, mas é o ${name(card.note.note.letter)}.`
          : `Está escrito ${name(card.letter)}, mas é o ${name(card.note.note.letter)}: `,
      );
      const cards = screen.getAllByRole('button', { name: /^Cartão \d/ });
      expect(cards).toHaveLength(4);
      expect(cards[q.correctIndex]).toHaveTextContent(`${name(card.letter)}${name(card.note.note.letter)}`);
      const sound = sounds.playSound.mock.calls[0]![0] as { events: unknown[] };
      expect(sound.events).toHaveLength(4);
    },
  );
});

describe('T4: writing and linking notes', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    sounds.playSound.mockClear();
  });

  async function open(part: string, level: number, fits: (q: TrailQuestion) => boolean) {
    const { questions, sent } = serve(part, level, fits);
    const user = userEvent.setup();
    renderAt(`/student/trail/part/${part}/play`);
    await screen.findByRole('region', { name: 'Respostas' });
    return { q: questions[0]!, sent, user };
  }
  const writes =
    (side: 'above' | 'below') =>
    (q: TrailQuestion): q is PlaceQuestion =>
      q.kind === 'place' && q.prompt.type === 'note' && q.prompt.side === side && q.start < q.targets[0]!;

  it('T4.6: "Pronto" waits for the first move; the arrows say the place, never the name', async () => {
    const { q, sent, user } = await open('T4.6', 2, writes('above'));
    if (q.kind !== 'place') throw new Error('place');
    expect(screen.getByRole('button', { name: 'Pronto' })).toBeDisabled();
    const up = screen.getByRole('button', { name: 'Subir a nota' });
    for (let step = q.start; step < q.targets[0]!; step++) await user.click(up);
    const said = document.querySelector('[aria-live=polite].sr-only')!;
    expect(said).toHaveTextContent(/linha|espaço|pauta/);
    expect(said).not.toHaveTextContent(/Dó|Ré|Mi|Fá|Sol|Lá|Si/);
    expect(sounds.playSound).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Pronto' }));
    expect(await screen.findByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
    expect(sent[0]).toMatchObject({ position: 0, step: q.targets[0] });
  });

  it('T4.6: on a computer, the arrow keys move the note and Enter sends it; another octave is ~', async () => {
    const { q, sent, user } = await open('T4.6', 2, writes('above'));
    if (q.kind !== 'place') throw new Error('place');
    const almost = q.targets[0]! - 7;
    const key = almost < q.start ? '{ArrowDown}' : '{ArrowUp}';
    await user.keyboard(key.repeat(Math.abs(almost - q.start)) + '{Enter}');
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'partial');
    expect(feedback).toHaveTextContent('mas o pedido era o de cima da pauta.');
    expect(sent[0]).toMatchObject({ step: almost });
  });

  const isPairs = (q: TrailQuestion) => q.kind === 'pairs';
  const cards = () => [...document.querySelectorAll<HTMLButtonElement>('button[data-look]')];

  it('T4.5 Pares: a line and the same number on both cards; a tap undoes it; "Pronto" waits for the 3', async () => {
    const { q, sent, user } = await open('T4.5', 1, isPairs);
    if (q.kind !== 'pairs') throw new Error('pairs');
    const ready = screen.getByRole('button', { name: 'Pronto' });
    // name first, then note: either side may start
    await user.click(cards()[3 + q.matches[0]!]!);
    await user.click(cards()[0]!);
    await user.click(cards()[1]!);
    await user.click(cards()[3 + q.matches[1]!]!);
    expect(document.querySelectorAll('[data-link]')).toHaveLength(2);
    expect(cards()[1]).toHaveTextContent('2');
    expect(cards()[3 + q.matches[1]!]).toHaveTextContent('2');
    await user.click(cards()[1]!);
    expect(document.querySelectorAll('[data-link]')).toHaveLength(1);
    await user.click(cards()[1]!);
    await user.click(cards()[3 + q.matches[1]!]!);
    expect(ready).toBeDisabled();
    await user.click(cards()[2]!);
    await user.click(cards()[3 + q.matches[2]!]!);
    await user.click(ready);
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent('Os 3 pares estão certos.');
    expect(sent[0]).toMatchObject({ position: 0, pairs: q.matches });
    const sound = sounds.playSound.mock.calls[0]![0] as { events: unknown[] };
    expect(sound.events).toHaveLength(3);
  });

  it('T4.5 Pares: with one pair right, ~ and the right pairs, the mistakes with ✗', async () => {
    const { q, user } = await open('T4.5', 1, isPairs);
    if (q.kind !== 'pairs') throw new Error('pairs');
    const [a, b, c] = q.matches as [number, number, number];
    for (const [card, name] of [a, c, b].entries()) {
      await user.click(cards()[card]!);
      await user.click(cards()[3 + name]!);
    }
    await user.click(screen.getByRole('button', { name: 'Pronto' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'partial');
    expect(within(feedback).getByRole('heading')).toHaveTextContent('Quase! Um par está certo.');
    expect(feedback).toHaveTextContent(/Na clave de (sol|fá), [ao] .+ é o /);
    expect(cards().map((card) => card.dataset.look)).toEqual([
      'correct',
      'wrong',
      'wrong',
      ...q.names.map((_, i) => (i === a ? 'correct' : 'missed')),
    ]);
  });

  it('T4.5 level 2: links the same note on the two clefs; after a mistake, where it is on the other', async () => {
    const { q, sent, user } = await open('T4.5', 2, isPairs);
    if (q.kind !== 'pairs') throw new Error('pairs');
    expect(screen.getByRole('heading', { name: 'Ligue as notas iguais' })).toBeInTheDocument();
    // the cards say their place, never the name
    for (const card of cards()) expect(card.getAttribute('aria-label')).not.toMatch(/Dó|Ré|Mi|Lá|Si/);
    const [a, b, c] = q.matches as [number, number, number];
    for (const [card, partner] of [b, c, a].entries()) {
      await user.click(cards()[card]!);
      await user.click(cards()[3 + partner]!);
    }
    await user.click(screen.getByRole('button', { name: 'Pronto' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'wrong');
    expect(feedback).toHaveTextContent(/Na clave de fá, o .+ fica .+\./);
    expect(sent[0]).toMatchObject({ pairs: [b, c, a] });
  });

  it('T4.5 level 2: "Qual pauta mostra a mesma nota?" tells what the other staff is', async () => {
    const octave = (q: TrailQuestion) =>
      q.kind === 'sameNote' && q.options.every((o) => o.note.letter === q.note.note.letter) && q.note.octave === 3;
    const { q, user } = await open('T4.5', 2, octave);
    if (q.kind !== 'sameNote') throw new Error('sameNote');
    const other = 2 - q.correctIndex;
    await user.click(screen.getByRole('button', { name: new RegExp(`^.*Pauta ${other}: nota`) }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent(`Era a Pauta ${q.correctIndex + 1}.`);
    expect(feedback).toHaveTextContent(/Na Pauta \d, o (Lá|Si) é mais grave\./);
  });

  it('T4.5 level 2: compares a note on each clef, and the same key is "Igual"', async () => {
    const same = (q: TrailQuestion) => q.kind === 'staffText' && q.options[q.correctIndex] === 'same';
    const { user } = await open('T4.5', 2, same);
    const title = 'A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?';
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Nota 1: .* na clave de/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Nota 2: .* na clave de/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Igual/ }));
    expect(await screen.findByRole('status')).toHaveTextContent(/As duas são o .+: a mesma tecla\./);
  });
});

/**
 * What the 1.0 screens tested and the 2.0 still does (phase 6): the volume check, a sound that
 * never plays after leaving, the words of every listening question, counting keys, naming a lit
 * key, the melody that lights up again and Monte a sequência.
 */
describe('v2.0: what the 1.0 screens also tested', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    sounds.playSound.mockClear();
    sounds.isSoundOn.mockImplementation(() => true);
  });

  it('asks "Você está ouvindo?" once, then plays the sounds of the question on their own', async () => {
    localStorage.removeItem('clube.volumeChecked');
    const { questions } = serve('T1.2', 1, (q) => q.kind === 'listen');
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2/play');
    expect(await screen.findByRole('heading', { name: 'Você está ouvindo?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Não ouvi' }));
    expect(screen.getByRole('status')).toHaveTextContent('Aumente o volume');
    await user.click(screen.getByRole('button', { name: 'Sim, estou ouvindo' }));
    expect(localStorage.getItem('clube.volumeChecked')).toBe('1');
    await screen.findByRole('region', { name: 'Respostas' });
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(q.sounds.length), { timeout: 3000 });
    expect(sounds.playSound.mock.calls.map((c) => c[0])).toEqual(q.sounds);
  });

  it('leaving in the gap between two sounds: the second one never plays', async () => {
    serve('T1.2', 1, (q) => q.kind === 'listen' && q.sounds.length === 2);
    renderAt('/student/trail/part/T1.2/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1));
    cleanup();
    // longer than the gap (half a second)
    await new Promise((r) => setTimeout(r, 800));
    expect(sounds.playSound).toHaveBeenCalledTimes(1);
  });

  it('every listening question of the 2.0 has its words: no text key, before or after the answer', async () => {
    const parts = OPEN_TRAIL.flatMap((stage) => stage.substages)
      .filter((p) => ['T1', 'T2', 'T3', 'T4'].includes(p.id.split('.')[0]!))
      .flatMap((p) => Array.from({ length: p.levels }, (_, i) => [p.id, i + 1] as const));
    const prompts = new Map<string, readonly [string, number]>();
    for (const [id, level] of parts)
      for (let seed = 1; seed <= 15; seed++)
        for (const q of drawTrailRound(id, level, seed))
          if (q.kind === 'listen' && !q.choose && !prompts.has(q.prompt)) prompts.set(q.prompt, [id, level]);
    // T1 (7 parts), T2.7, T3.7 and T4.8
    expect(prompts.size).toBeGreaterThan(30);
    const raw = /listen\.|\{\{|undefined/;
    for (const [prompt, [id, level]] of prompts) {
      const q = serve(id, level, asks(prompt)).questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
      const user = userEvent.setup();
      renderAt(`/student/trail/part/${id}/play`);
      const answers = await screen.findByRole('region', { name: 'Respostas' });
      expect(document.body.textContent, prompt).not.toMatch(raw);
      // the answers open when the melody has played to its end
      await vi.waitFor(
        () => expect(screen.queryByText('Ouça até o fim para responder.'), `${prompt} (${id})`).toBeNull(),
        SOUNDS_PLAYED,
      );
      // A5: the numbered keys answer, by tap only
      const key = q.options[q.correctIndex]!;
      if (key.kind === 'key') await user.click(document.querySelector(`button[data-midi="${key.value}"]`)!);
      else await user.keyboard(String(q.correctIndex + 1));
      const ready = within(answers).queryByRole('button', { name: 'Pronto' });
      if (ready) await user.click(ready);
      const feedback = await screen.findByRole('status').catch(() => {
        throw new Error(`${prompt} (${id}): no feedback after the answer`);
      });
      expect(feedback.textContent, prompt).not.toMatch(raw);
      cleanup();
    }
  }, 120_000);

  it('counts: the black keys of a lit group, and the Dós of a keyboard', async () => {
    const group = serve('T2.1', 1, asks('countBlacks')).questions[0] as Extract<TrailQuestion, { kind: 'keyChoice' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.1/play');
    expect(await screen.findByRole('heading', { name: 'Quantas pretas tem este grupo?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: group.options[group.correctIndex]! }));
    expect(await screen.findByRole('heading', { name: /^Isso! (Duas|Três) pretas juntas\.$/ })).toBeInTheDocument();
    cleanup();

    const dos = serve('T2.6', 1, asks('countNotes')).questions[0] as Extract<TrailQuestion, { kind: 'keyChoice' }>;
    renderAt('/student/trail/part/T2.6/play');
    expect(await screen.findByRole('heading', { name: /^Quantos (Dós|Sols) tem este teclado\?$/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: dos.options[(dos.correctIndex + 1) % dos.options.length]! }));
    const right = dos.options[dos.correctIndex]!;
    expect(await screen.findByRole('heading', { name: new RegExp(`^São ${right} `) })).toBeInTheDocument();
  });

  it('T2.4: a lit key and its names; T2.5: the name before or after, lit on the keyboard after the answer', async () => {
    const lit = serve('T2.4', 3, (q) => q.kind === 'name').questions[0] as Extract<TrailQuestion, { kind: 'name' }>;
    renderAt('/student/trail/part/T2.4/play');
    expect(await screen.findByRole('heading', { name: 'Que nota é esta?' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /uma tecla acesa/ })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^(Dó|Ré|Mi|Fá|Sol|Lá|Si)$/ })).toHaveLength(lit.options.length);
    cleanup();

    const { questions } = serve(
      'T2.5',
      1,
      (q) => q.kind === 'name' && (q.stimulus.type === 'after' || q.stimulus.type === 'before'),
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'name' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.5/play');
    expect(
      await screen.findByRole('heading', { name: /(Que nota|qual) vem (antes|depois) do (Dó|Ré|Mi|Fá|Sol|Lá|Si)\?$/ }),
    ).toBeInTheDocument();
    await user.keyboard(String(q.correctIndex + 1));
    const ready = screen.queryByRole('button', { name: 'Pronto' });
    if (ready) await user.click(ready);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: /^Isso!/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /acesos no teclado$/ })).toBeInTheDocument();
  });

  it('T2.7: after a mistake the melody plays again, its keys lit with the names', async () => {
    const { questions } = serve('T2.7', 1, asks('whichNames'));
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.7/play');
    const answers = await screen.findByRole('region', { name: 'Respostas' });
    await vi.waitFor(() => expect(within(answers).getAllByRole('button')[0]).toBeEnabled(), SOUNDS_PLAYED);
    await user.keyboard(String(((q.correctIndex + 1) % q.options.length) + 1));
    const ready = within(answers).queryByRole('button', { name: 'Pronto' });
    if (ready) await user.click(ready);
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'wrong');
    expect(screen.getByRole('img', { name: 'As teclas da melodia, com os nomes' })).toBeInTheDocument();
    const before = sounds.playSound.mock.calls.length;
    await vi.waitFor(() => expect(sounds.playSound.mock.calls.length).toBeGreaterThan(before), SOUNDS_PLAYED);
    // played again with its keys lighting one by one
    expect(sounds.playSound.mock.lastCall![1]).toEqual(expect.any(Function));
  });

  const NAMES: Record<string, string> = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
  const nameCard = (letter: string) =>
    within(screen.getByRole('group', { name: 'Nomes para escolher' }))
      .getAllByRole('button', { name: NAMES[letter]! })
      .find((b) => !(b as HTMLButtonElement).disabled)!;

  it('T4.7 Monte a sequência: all in order is right, and every note sounds', async () => {
    const { questions, sent } = serve('T4.7', 1, (q) => q.kind === 'sequence');
    const q = questions[0] as Extract<TrailQuestion, { kind: 'sequence' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.7/play');
    expect(await screen.findByRole('heading', { name: 'Monte a sequência' })).toBeInTheDocument();
    for (const name of q.answer) await user.click(nameCard(name));
    await user.click(screen.getByRole('button', { name: 'Pronto' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'correct');
    expect(feedback).toHaveTextContent(`As ${q.answer.length} notas estão em ordem.`);
    expect(sent[0]).toMatchObject({ names: q.answer });
    const { events } = sounds.playSound.mock.lastCall![0] as { events: unknown[] };
    expect(events).toHaveLength(q.answer.length);
  });

  it('T4.7 Monte a sequência: two places swapped are ~, each place marked', async () => {
    const swappable = (q: TrailQuestion) => q.kind === 'sequence' && q.answer[0] !== q.answer[1];
    const { questions } = serve('T4.7', 1, swappable);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'sequence' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.7/play');
    await screen.findByRole('heading', { name: 'Monte a sequência' });
    const [a, b, ...rest] = q.answer;
    for (const name of [b!, a!, ...rest]) await user.click(nameCard(name));
    await user.click(screen.getByRole('button', { name: 'Pronto' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'partial');
    expect(feedback).toHaveTextContent(`Quase! ${rest.length} de ${q.answer.length} certas.`);
    const places = within(screen.getByRole('list', { name: 'Sua sequência' })).getAllByRole('listitem');
    expect(places.map((li) => li.dataset.result)).toEqual(['wrong', 'wrong', ...rest.map(() => 'correct')]);
  });
});

describe('T8 · Monte a escala com nome e sinal (EM25): the pitches sent to the audio', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    sounds.playSound.mockClear();
  });

  const heard = () =>
    (sounds.playSound.mock.lastCall![0] as { events: { pitch: string }[] }).events.map((e) => e.pitch);
  const semitones = (pitches: readonly string[]) => {
    const midi = pitches.map((p) => midiOf(parsePitchedNote(p)));
    return midi.slice(1).map((m, i) => m - midi[i]!);
  };
  const whole = (q: TrailQuestion) => q.kind === 'scaleSequence' && q.spelling === true && q.slots.length === 8;

  it('the whole scale right sounds one octave up, T T ST T T T ST: never back an octave after the Si', async () => {
    const { questions } = serve('T8.4', 1, whole, (part, level, seed) =>
      drawEvidencedRound(part, level, seed).map((q) => q.question),
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'scaleSequence' }>;
    renderAt('/student/trail/part/T8.4/play');
    const feedback = await spell(q, q.answer);
    expect(feedback).toHaveAttribute('data-result', 'correct');
    const pitches = heard();
    expect(pitches).toHaveLength(8);
    expect(semitones(pitches)).toEqual([2, 2, 1, 2, 2, 2, 1]);
    expect(pitches[0]!.slice(0, -1)).toBe(pitches[7]!.slice(0, -1));
  });

  it('a wrong spelling is ~ or ✗, and the right scale sounds, in its register', async () => {
    const { questions } = serve('T8.4', 1, whole, (part, level, seed) =>
      drawEvidencedRound(part, level, seed).map((q) => q.question),
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'scaleSequence' }>;
    renderAt('/student/trail/part/T8.4/play');
    // every name with no sign: the place of the ♯ is wrong
    const unsigned = q.answer.map((i) => {
      const card = q.bank[i]!;
      if (card.kind !== 'name') throw new Error('EM25 has names');
      return q.bank.findIndex(
        (b) => b.kind === 'name' && b.note.note.letter === card.note.note.letter && b.note.note.accidental === 0,
      );
    });
    const feedback = await spell(q, unsigned);
    expect(feedback).not.toHaveAttribute('data-result', 'correct');
    expect(semitones(heard())).toEqual([2, 2, 1, 2, 2, 2, 1]);
    expect(heard().some((p) => p.includes('#'))).toBe(true);
  });
});

/*
 * T9 · Percepção auditiva: what reaches the audio, checked against the theory itself (the lesson of
 * EM25: the names and the answer can be right while another register sounds). The pitches heard are
 * worked out here from the staff of the right answer: its key signature, its local signs, its octave.
 */
describe('T9 · the pitches sent to the audio', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    sounds.playSound.mockClear();
    sounds.isSoundOn.mockImplementation(() => true);
  });

  const heardMidi = (call: number) =>
    (sounds.playSound.mock.calls[call]![0] as { events: { pitch: string }[] }).events.map((e) =>
      midiOf(parsePitchedNote(e.pitch)),
    );

  it('AC59: the stretch heard is the right staff read with its key signature, in its written octave', async () => {
    const { questions } = serve(
      'T9.8',
      2,
      (q) => q.kind === 'listen' && q.prompt === 't9WhichStaff',
      (part, level, seed) => drawEvidencedRound(part, level, seed).map((q) => q.question),
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const right = q.options[q.correctIndex]!;
    if (right.kind !== 'keyStaff') throw new Error('AC59 answers with staves');
    const { clef, signs, notes } = right.value;
    const expected = effectivePitches([notes], keyOfSymbols(signs, clef)).map(midiOf);
    renderAt('/student/trail/part/T9.8/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(heardMidi(0)).toEqual(expected);
    // at least one note is altered by the key signature, so a plain reading would sound otherwise
    expect(expected).not.toEqual(effectivePitches([notes]).map(midiOf));
  });

  it('AC62 and AC63: the screen plays the stored sounds as they are, a tied note never attacked again', async () => {
    const { questions } = serve(
      'T9.8',
      3,
      (q) => q.kind === 'listen' && (q.prompt === 't9CheckPlay' || q.prompt === 't9WhichPlay'),
      (part, level, seed) => drawEvidencedRound(part, level, seed).map((q) => q.question),
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    renderAt('/student/trail/part/T9.8/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(q.sounds.length), { timeout: 5000 });
    expect(sounds.playSound.mock.calls.map((c) => c[0])).toEqual(q.sounds);
    // each written note is one attack, but a tied continuation adds none
    if (q.score) {
      const attacks = q.score.notes.filter((n, i) => !n.rest && !(i > 0 && q.score!.notes[i - 1]!.tie)).length;
      for (const [i] of q.sounds.entries()) expect(heardMidi(i)).toHaveLength(attacks);
    }
  });
});

/*
 * Ponha na pauta: the note heard after the answer (the right one, whatever was sent). Under a key
 * signature (T9, AC43 and AC44) the place is written with no sign and sounds as the key signature
 * makes it; the earlier stages keep theirs. Each expectation comes from the question itself, never
 * from the screen's code: the lit key (AC44, T3.6), the name asked (AC43, T7), the place (T4.6).
 */
describe('Ponha na pauta: the pitch sent to the audio after the answer', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    vi.mocked(playNote).mockClear();
  });
  const evidenced = (part: string, level: number, seed: number) =>
    drawEvidencedRound(part, level, seed).map((q) => q.question);

  const heard = () => midiOf(vi.mocked(playNote).mock.lastCall![0] as PitchedNote);
  /** A place next to the right one, inside the stretch: a wrong answer. */
  const wrongPlace = (q: PlaceQuestion) => (q.targets[0]! + 1 <= q.maxStep ? q.targets[0]! + 1 : q.targets[0]! - 1);

  // the five keys but Dó (AC43 and AC44 always have a key signature), both clefs, a letter the key
  // signature alters and one it does not; every other case answered wrong
  const T9_CASES = (['AC43', 'AC44'] as const).flatMap((family) =>
    (
      [
        ['G', 'treble', true],
        ['G', 'bass', false],
        ['D', 'bass', true],
        ['D', 'treble', false],
        ['F', 'treble', true],
        ['F', 'bass', false],
        ['Bb', 'bass', true],
        ['Bb', 'treble', false],
      ] as const
    ).map(([key, clef, altered], i) => ({ family, key, clef, altered, wrong: i % 2 === 1 })),
  );
  const KEY_SIGNS: Record<string, readonly string[]> = { G: ['F'], D: ['F', 'C'], F: ['B'], Bb: ['B', 'E'] };

  it.each(T9_CASES)(
    'T9 $family, $key maior on the $clef clef, altered letter: $altered, wrong: $wrong',
    async ({ family, key, clef, altered, wrong }) => {
      const fits = (q: TrailQuestion): boolean => {
        if (q.kind !== 'place' || !q.key || q.clefSign !== clef) return false;
        if ((family === 'AC43') !== (q.prompt.type === 'spelled')) return false;
        if (family === 'AC44' && q.prompt.type !== 'key') return false;
        const names = keyOfSymbols(q.key, clef);
        if (names.map((n) => n.letter).join() !== KEY_SIGNS[key]!.join()) return false;
        const want = key === 'G' || key === 'D' ? 1 : -1;
        if (names.some((n) => n.accidental !== want)) return false;
        const letter = noteAtStep(q.targets[0]!, clef).note.letter;
        return names.some((n) => n.letter === letter) === altered;
      };
      const { questions } = serve('T9.6', 3, fits, evidenced);
      const q = questions[0] as PlaceQuestion;
      renderAt('/student/trail/part/T9.6/play');
      const feedback = await write(q, wrong ? wrongPlace(q) : q.targets[0]!);
      expect(feedback).toHaveAttribute('data-result', wrong ? expect.stringMatching(/partial|wrong/) : 'correct');
      const octave = noteAtStep(q.targets[0]!, clef).octave;
      const expected =
        q.prompt.type === 'key'
          ? q.prompt.keyboard.lit[0]!
          : q.prompt.type === 'spelled'
            ? midiOf(
                pitchedNote(q.prompt.letter, octave, q.prompt.sign === 'sharp' ? 1 : q.prompt.sign === 'flat' ? -1 : 0),
              )
            : NaN;
      expect(heard()).toBe(expected);
      // the key signature changes what sounds exactly when it alters the letter
      expect(heard() !== midiOf(noteAtStep(q.targets[0]!, clef))).toBe(altered);
    },
  );

  it('T3.6 and T4.6, no key signature: the lit key, the natural note on its place', async () => {
    const { questions } = serve('T3.6', 2, (q) => q.kind === 'place' && q.prompt.type === 'key');
    const q = questions[0] as PlaceQuestion;
    renderAt('/student/trail/part/T3.6/play');
    await write(q, q.targets[0]!);
    if (q.prompt.type !== 'key') throw new Error('key');
    expect(heard()).toBe(q.prompt.keyboard.lit[0]);
    cleanup();
    vi.mocked(playNote).mockClear();
    const four = serve('T4.6', 2, (x) => x.kind === 'place' && x.prompt.type === 'note').questions[0] as PlaceQuestion;
    renderAt('/student/trail/part/T4.6/play');
    await write(four, wrongPlace(four));
    expect(heard()).toBe(midiOf(noteAtStep(four.targets[0]!, four.clefSign ?? 'treble')));
  });

  it('T7.5, the sign chosen apart: the name asked sounds, the sign written before at that place held', async () => {
    const { questions } = serve(
      'T7.5',
      3,
      (q) => q.kind === 'place' && q.prompt.type === 'spelled' && q.context !== undefined,
      evidenced,
    );
    const q = questions[0] as PlaceQuestion;
    if (q.prompt.type !== 'spelled') throw new Error('spelled');
    const answer = rightAnswerOf(q);
    if (!('step' in answer)) throw new Error('step');
    renderAt('/student/trail/part/T7.5/play');
    const sign = 'sign' in answer ? answer.sign : 'none';
    await write(q, answer.step, ptBR.pitch.words[sign === 'none' ? 'noSign' : sign]);
    const clef = q.clefSign ?? 'treble';
    const accidental = q.prompt.sign === 'sharp' ? 1 : q.prompt.sign === 'flat' ? -1 : 0;
    expect(heard()).toBe(midiOf(pitchedNote(q.prompt.letter, noteAtStep(answer.step, clef).octave, accidental)));
  });
});

describe('T9 · Monte a sequência lida na pauta (AC40): the pitches sent to the audio', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    sounds.playSound.mockClear();
  });

  it('the same name in two octaves sounds in each written octave, not in the octave of its card', async () => {
    // a row with one name twice, an octave apart (Sol2 … Sol3): one card of the bank for both
    const twoOctaves = (q: TrailQuestion) => {
      if (q.kind !== 'scaleSequence' || q.ask !== 'readKeyStaff' || !q.keyStaff) return false;
      const notes = q.keyStaff.notes;
      return notes.some((n, i) => notes.some((m, j) => j < i && m.letter === n.letter && m.octave !== n.octave));
    };
    const { questions } = serve('T9.6', 2, twoOctaves, (part, level, seed) =>
      drawEvidencedRound(part, level, seed).map((q) => q.question),
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'scaleSequence' }>;
    const staff = q.keyStaff!;
    const expected = effectivePitches([staff.notes], keyOfSymbols(staff.signs, staff.clef)).map(midiOf);
    const user = userEvent.setup();
    renderAt('/student/trail/part/T9.6/play');
    const bank = await screen.findByRole('group', { name: ptBR.scale.sequence.cards });
    for (const card of q.answer) await user.click(within(bank).getAllByRole('button')[card]!);
    await user.click(screen.getByRole('button', { name: ptBR.sequence.ready }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'correct');
    await user.click(within(feedback).getByRole('button', { name: ptBR.round.listenNote }));
    const heard = (sounds.playSound.mock.lastCall![0] as { events: { pitch: string }[] }).events.map((e) =>
      midiOf(parsePitchedNote(e.pitch)),
    );
    expect(heard).toEqual(expected);
  });
});

/*
 * T10 · Intervalos: what reaches the audio, checked against what is written or asked, worked out here
 * from the question (pitches, register, attacks, durations), never from the screen's code.
 */
describe('T10 · the intervals sent to the audio', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    sounds.playSound.mockClear();
    sounds.isSoundOn.mockImplementation(() => true);
    vi.mocked(playKey).mockClear();
  });
  const evidenced = (part: string, level: number, seed: number) =>
    drawEvidencedRound(part, level, seed).map((q) => q.question);
  type Played = { events: { pitch: string; at: number; duration: number }[]; length?: number };
  const played = (call: number) => sounds.playSound.mock.calls.at(call)![0] as Played;
  const pitches = (sound: Played) => sound.events.map((e) => midiOf(parsePitchedNote(e.pitch)));
  const attacks = (sound: Played) => sound.events.map((e) => e.at);

  it('T10.9: each distance heard is the one of its answer; two notes together start in the same instant', async () => {
    const { questions } = serve(
      'T10.9',
      5,
      (q) => q.kind === 'listen' && q.prompt === 't10Distance' && q.options[0]?.kind === 'semitones',
      evidenced,
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    renderAt('/student/trail/part/T10.9/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(q.sounds.length), { timeout: 3000 });
    const heard = played(0);
    const [a, b] = pitches(heard);
    const right = q.options[q.correctIndex]!;
    expect(right).toEqual({ kind: 'semitones', value: Math.abs(b! - a!) });
    expect(attacks(heard)).toEqual([0, 0]);
    expect(heard.events.every((e) => e.duration === 0.5)).toBe(true);
    // on the screen as long as two notes in a row: the length never tells them apart
    expect(heard.length).toBeCloseTo(1.15);
  });

  it('Relâmpago on a staff: nothing before the answer; after it, the two written notes, in order', async () => {
    const { questions } = serve(
      'T10.5',
      1,
      (q) => q.kind === 'noteInterval' && q.visual?.type === 'staff' && !q.spot,
      evidenced,
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'noteInterval' }>;
    if (q.visual?.type !== 'staff') throw new Error('staff');
    const user = userEvent.setup();
    renderAt('/student/trail/part/T10.5/play');
    const answers = await screen.findByRole('region', { name: ptBR.round.answersRegion });
    expect(sounds.playSound).not.toHaveBeenCalled();
    await user.click(within(answers).getAllByRole('button')[q.correctIndex]!);
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'correct');
    await user.click(within(feedback).getByRole('button', { name: ptBR.round.listenNote }));
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1));
    expect(pitches(played(0))).toEqual(q.visual.pair.map(midiOf));
    expect(attacks(played(0))).toEqual([0, 0.65]);
  });

  it('a bar (T10.10): what sounds after the answer is what the key signature and the signs make of the two notes', async () => {
    const altered = (q: TrailQuestion) => {
      if (q.kind !== 'noteInterval' || q.visual?.type !== 'measure' || !q.visual.score.key?.length) return false;
      const { score } = q.visual;
      const letters = keyOfSymbols(score.key!, score.clef!).map((n) => n.letter);
      return score.notes.slice(score.pair!, score.pair! + 2).some((n) => letters.includes(n.pitch!.note.letter));
    };
    const { questions } = serve('T10.10', 2, altered, evidenced);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'noteInterval' }>;
    if (q.visual?.type !== 'measure') throw new Error('measure');
    const { score } = q.visual;
    // read by hand: the last sign at the same place in the bar, else the key signature
    const signs = keyOfSymbols(score.key!, score.clef!);
    const barOf = (i: number) => score.bars.filter((b) => b <= i).length;
    const sounding = (i: number) => {
      const { note, octave } = score.notes[i]!.pitch!;
      let accidental = signs.find((s) => s.letter === note.letter)?.accidental ?? 0;
      for (let j = 0; j <= i; j++) {
        const other = score.notes[j]!;
        if (barOf(j) !== barOf(i) || other.pitch!.note.letter !== note.letter || other.pitch!.octave !== octave)
          continue;
        if (other.sign && other.sign !== 'none')
          accidental = other.sign === 'sharp' ? 1 : other.sign === 'flat' ? -1 : 0;
      }
      return midiOf(pitchedNote(note.letter, octave, accidental));
    };
    const user = userEvent.setup();
    renderAt('/student/trail/part/T10.10/play');
    const answers = await screen.findByRole('region', { name: ptBR.round.answersRegion });
    await user.click(within(answers).getAllByRole('button')[q.correctIndex]!);
    const feedback = await screen.findByRole('status');
    await user.click(within(feedback).getByRole('button', { name: ptBR.round.listenNote }));
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1));
    expect(pitches(played(0))).toEqual([sounding(score.pair!), sounding(score.pair! + 1)]);
  });

  it('Ache no instrumento (T10.7): the key is silent; a wrong one is heard from the start, then the right one', async () => {
    const { questions } = serve('T10.7', 1, (q) => q.kind === 'find' && q.prompt.type === 'interval', evidenced);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'find' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T10.7/play');
    await screen.findByRole('region', { name: ptBR.round.answersRegion });
    const start = q.keyboard.lit[0]!;
    const wrong = [...document.querySelectorAll('button[data-midi]')]
      .map((b) => Number(b.getAttribute('data-midi')))
      .find((m) => m !== q.targets[0] && m !== start)!;
    await user.click(document.querySelector(`button[data-midi="${wrong}"]`)!);
    expect(playKey).not.toHaveBeenCalled();
    expect(sounds.playSound).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: ptBR.sequence.ready }));
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(2));
    expect([pitches(played(0)), pitches(played(1))]).toEqual([
      [start, wrong],
      [start, q.targets[0]],
    ]);
  });

  it('the second note by ear (IN72): the keys wait for the sound, which starts on the lit key', async () => {
    const { questions } = serve('T10.9', 5, (q) => q.kind === 'find' && q.prompt.type === 'heard', evidenced);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'find' }>;
    const user = userEvent.setup();
    let end: () => void = () => undefined;
    sounds.playSound.mockImplementationOnce(() => new Promise<void>((resolve) => (end = resolve)));
    renderAt('/student/trail/part/T10.9/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(pitches(played(0))).toEqual([q.keyboard.lit[0], q.targets[0]]);
    expect(attacks(played(0))).toEqual([0, 0.65]);
    const key = document.querySelector(`button[data-midi="${q.targets[0]}"]`)!;
    await user.click(key);
    expect(screen.getByRole('button', { name: ptBR.sequence.ready })).toBeDisabled();
    end();
    await vi.waitFor(() => expect(screen.queryByText(ptBR.listen.hearToTheEnd)).toBeNull());
    await user.click(key);
    await user.click(screen.getByRole('button', { name: ptBR.sequence.ready }));
    expect(await screen.findByRole('status')).toHaveAttribute('data-result', 'correct');
  });

  it.each([
    ['T10.7', 2, 'interval'],
    ['T10.7', 3, 'change'],
    ['T10.8', 1, 'invert'],
    ['T10.2', 2, 'number'],
  ] as const)(
    'Ponha na pauta, %s level %i (%s): the fixed note and the right one sound, in order',
    async (part, level, type) => {
      const { questions } = serve(part, level, (q) => q.kind === 'place' && q.prompt.type === type, evidenced);
      const q = questions[0] as PlaceQuestion;
      const p = q.prompt;
      const fixed = p.type === 'invert' ? p.kept : 'from' in p ? (p.from as PitchedNote) : undefined;
      const answer = rightAnswerOf(q);
      if (!('step' in answer)) throw new Error('step');
      const sign = 'sign' in answer ? answer.sign! : 'none';
      const user = userEvent.setup();
      renderAt(`/student/trail/part/${part}/play`);
      await screen.findByRole('region', { name: ptBR.round.answersRegion });
      await user.click(
        screen.getByRole('button', { name: ptBR.pitch.words[sign === 'none' ? 'noSign' : sign], exact: true } as never),
      );
      const arrow = screen.getByRole('button', { name: answer.step > q.start ? 'Subir a nota' : 'Descer a nota' });
      for (let i = 0; i < Math.abs(answer.step - q.start); i++) await user.click(arrow);
      await user.click(screen.getByRole('button', { name: 'Pronto' }));
      expect(await screen.findByRole('status')).toHaveAttribute('data-result', 'correct');
      await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1));
      const place = noteAtStep(answer.step, q.clefSign ?? 'treble');
      const accidental = sign === 'sharp' ? 1 : sign === 'flat' ? -1 : 0;
      expect(pitches(played(0))).toEqual([
        midiOf(fixed!),
        midiOf(pitchedNote(place.note.letter, place.octave, accidental)),
      ]);
    },
  );
});

/*
 * T11 · Escalas menores: what reaches the audio, against the scales written here by hand (steps in
 * semitones, names), never against the generator or the screen's code.
 */
describe('T11 · the minor scales sent to the audio', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    sounds.playSound.mockClear();
    sounds.isSoundOn.mockImplementation(() => true);
    vi.mocked(playNote).mockClear();
  });
  const evidenced = (part: string, level: number, seed: number) =>
    drawEvidencedRound(part, level, seed).map((q) => q.question);
  type Played = { events: { pitch: string; at: number; duration: number }[] };
  const played = (call: number) => (sounds.playSound.mock.calls.at(call)![0] as Played).events;
  const midi = (events: Played['events']) => events.map((e) => midiOf(parsePitchedNote(e.pitch)));
  const steps = (keys: readonly number[]) => keys.slice(1).map((k, i) => k - keys[i]!);
  const gaps = (events: Played['events']) => steps(events.map((e) => Math.round(e.at * 1000)));
  const classes = (keys: readonly number[]) => keys.map((k) => k % 12);

  const UP = { natural: [2, 1, 2, 2, 1, 2, 2], harmonic: [2, 1, 2, 2, 1, 3, 1], melodic: [2, 1, 2, 2, 2, 2, 1] };
  const DOWN = {
    natural: [-2, -2, -1, -2, -2, -1, -2],
    harmonic: [-1, -3, -1, -2, -2, -1, -2],
    melodic: [-2, -2, -1, -2, -2, -1, -2],
  };

  it.each(['natural', 'harmonic', 'melodic'] as const)(
    'EMN40, %s: eight notes of that form, one octave up, evenly spaced',
    async (form) => {
      const at = ['natural', 'harmonic', 'melodic'].indexOf(form);
      const { questions } = serve(
        'T11.8',
        2,
        (q) => q.kind === 'listen' && q.prompt === 'minorForm' && q.correctIndex === at,
        evidenced,
      );
      expect(questions[0]!.kind).toBe('listen');
      renderAt('/student/trail/part/T11.8/play');
      await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1), { timeout: 3000 });
      expect(steps(midi(played(0)))).toEqual(UP[form]);
      expect(new Set(gaps(played(0))).size).toBe(1);
      // the form is said by the name of the right button, in the order of the sheet
      expect(screen.getByRole('button', { name: new RegExp(`^${['Natural', 'Harmônica', 'Melódica clássica'][at]}`) }));
    },
  );

  it('EMN37: the names of the right option are the notes heard, in their order', async () => {
    const { questions } = serve('T11.8', 1, (q) => q.kind === 'listen' && q.prompt === 'scaleOfRun', evidenced);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const right = q.options[q.correctIndex]!;
    if (right.kind !== 'run') throw new Error('run');
    renderAt('/student/trail/part/T11.8/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(classes(midi(played(0)))).toEqual(classes(right.value.map((n) => midiOf(n!))));
    expect(midi(played(0))).toHaveLength(8);
  });

  it('EMN41: 15 notes up and down with one top note; the options show from the 5 to the 8 and back', async () => {
    const { questions } = serve('T11.8', 3, (q) => q.kind === 'listen' && q.prompt === 'scaleThereAndBack', evidenced);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const right = q.options[q.correctIndex]!;
    if (right.kind !== 'run') throw new Error('run');
    renderAt('/student/trail/part/T11.8/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1), { timeout: 3000 });
    const keys = midi(played(0));
    const shapes = (['natural', 'harmonic', 'melodic'] as const).map((f) => [...UP[f], ...DOWN[f]].join());
    expect(shapes).toContain(steps(keys).join());
    expect(classes(keys.slice(4, 11))).toEqual(classes(right.value.map((n) => midiOf(n!))));
    // the top tonic is attacked once, and no attack is late
    expect(new Set(gaps(played(0))).size).toBe(1);
  });

  it('EMN29: melodic from the 5 to the 8 and back: the 6 and the 7 raised only on the way up', async () => {
    const { questions } = serve('T11.6', 3, (q) => q.kind === 'scaleSequence' && q.ask === 'thereAndBack', evidenced);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'scaleSequence' }>;
    renderAt('/student/trail/part/T11.6/play');
    expect(await spell(q, q.answer)).toHaveAttribute('data-result', 'correct');
    expect(steps(midi(played(-1)))).toEqual([2, 2, 1, -2, -2, -1]);
  });

  it.each([
    ['T11.2', 2, UP.natural],
    ['T11.5', 3, DOWN.harmonic],
    ['T11.6', 2, DOWN.melodic],
  ] as const)(
    'a whole scale written (%s level %i) sounds in its own way, inside one octave',
    async (part, level, way) => {
      const down = way[0]! < 0;
      const { questions } = serve(
        part,
        level,
        (q) => q.kind === 'scaleSequence' && q.slots.length === 8 && (q.direction === 'down') === down,
        evidenced,
      );
      const q = questions[0] as Extract<TrailQuestion, { kind: 'scaleSequence' }>;
      renderAt(`/student/trail/part/${part}/play`);
      expect(await spell(q, q.answer)).toHaveAttribute('data-result', 'correct');
      expect(steps(midi(played(-1)))).toEqual(way);
    },
  );

  it('EMN44: another right motif than the stored one is right, and the notes heard are the written ones', async () => {
    const { questions } = serve(
      'T11.9',
      2,
      (q) => q.kind === 'scaleSequence' && q.motif?.order === 'changing',
      evidenced,
    );
    const q = questions[0] as Extract<TrailQuestion, { kind: 'scaleSequence' }>;
    const [a, b, c] = q.answer as [number, number, number];
    renderAt('/student/trail/part/T11.9/play');
    const order = [b, a, c];
    expect(await spell(q, order)).toHaveAttribute('data-result', 'correct');
    const heard = midi(played(-1));
    const written = order.map((i) => {
      const card = q.bank[i]!;
      if (card.kind !== 'name') throw new Error('names');
      return midiOf(card.note) % 12;
    });
    expect(classes(heard).slice(-3)).toEqual(written);
    // every note between the tonic and the one above it
    expect(Math.max(...heard) - Math.min(...heard)).toBeLessThanOrEqual(12);
  });

  it.each([
    ['after a bar line the key signature is back', true],
    ['in the same bar the sign written before still counts', false],
  ] as const)('EMN32, %s: the note heard is the one the sign makes', async (_, bar) => {
    const { questions } = serve(
      'T11.7',
      2,
      (q) => q.kind === 'place' && q.context !== undefined && Boolean(q.context.bar) === bar,
      evidenced,
    );
    const q = questions[0] as PlaceQuestion;
    const answer = rightAnswerOf(q);
    if (!('step' in answer)) throw new Error('step');
    const sign = 'sign' in answer ? answer.sign! : 'none';
    renderAt('/student/trail/part/T11.7/play');
    const word = {
      none: ptBR.pitch.words.noSign,
      sharp: ptBR.pitch.words.sharp,
      flat: ptBR.pitch.words.flat,
      natural: ptBR.pitch.words.natural,
    }[sign];
    expect(await write(q, answer.step, word)).toHaveAttribute('data-result', 'correct');
    const { note, octave } = noteAtStep(answer.step, q.clefSign ?? 'treble');
    // read by hand: its own sign, else the one before it in the same bar at the same place, else the key's
    const alter = { sharp: 1, flat: -1, natural: 0 } as const;
    const fromKey = keyOfSymbols(q.key ?? [], q.clefSign ?? 'treble').find((n) => n.letter === note.letter)?.accidental;
    const before = !bar && q.context!.step === answer.step && q.context!.sign !== 'none' ? q.context!.sign : undefined;
    const accidental: Accidental = sign !== 'none' ? alter[sign] : before ? alter[before] : (fromKey ?? 0);
    await vi.waitFor(() => expect(playNote).toHaveBeenCalled());
    expect(midiOf(vi.mocked(playNote).mock.lastCall![0] as PitchedNote)).toBe(
      midiOf(pitchedNote(note.letter, octave, accidental)),
    );
  });
});

/*
 * T12 · Tríades e cifras: what reaches the audio in each kind of screen, for a right, a partly right and a
 * wrong answer, against the semitones written here by hand, never against the screen's own code.
 */
describe('T12 · the chords sent to the audio', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    settings.change({ soundOn: true });
    sounds.playSound.mockClear();
    sounds.isSoundOn.mockImplementation(() => true);
    vi.mocked(playKey).mockClear();
    vi.mocked(playNote).mockClear();
  });
  const evidenced = (part: string, level: number, seed: number) =>
    drawEvidencedRound(part, level, seed).map((q) => q.question);
  /** What one call to the player plays: for each attack, in order, the keys that start together. */
  const attacksOf = (sound: unknown) => {
    const attacks = new Map<number, number[]>();
    for (const e of (sound as { events: { pitch: string; at: number }[] }).events)
      attacks.set(e.at, [...(attacks.get(e.at) ?? []), midiOf(parsePitchedNote(e.pitch))]);
    return [...attacks].sort(([a], [b]) => a - b).map(([, keys]) => keys.sort((a, b) => a - b));
  };
  const calls = () => sounds.playSound.mock.calls.map(([sound]) => attacksOf(sound));
  /** Leaves time for a sound that should not come. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

  /** Semitones from the root to the third and to the fifth. */
  const SHAPE: Record<string, readonly [number, number]> = {
    major: [4, 7],
    minor: [3, 7],
    flatFifth: [3, 6],
    degree: [3, 6],
    dim: [3, 6],
    sharpFifth: [4, 8],
    plus: [4, 8],
    aug: [4, 8],
    aum: [4, 8],
  };
  const over = (root: number, mark: string) => SHAPE[mark]!.map((s) => root + s) as [number, number];
  const sorted = (...keys: number[]) => keys.sort((a, b) => a - b);

  type Find = Extract<TrailQuestion, { kind: 'find' }>;
  const listenAgain = async (user: ReturnType<typeof userEvent.setup>) => {
    sounds.playSound.mockClear();
    const feedback = screen.getByRole('status');
    await user.click(within(feedback).getByRole('button', { name: ptBR.round.listenNote }));
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalled());
    return calls();
  };
  const tapKeys = async (user: ReturnType<typeof userEvent.setup>, keys: readonly number[]) => {
    for (const k of keys) await user.click(document.querySelector(`button[data-midi="${k}"]`)!);
  };
  /** Two keys of the keyboard that are neither lit nor right. */
  const wrongKeys = (q: Find) =>
    [...document.querySelectorAll('button[data-midi]')]
      .map((b) => Number(b.getAttribute('data-midi')))
      .filter((k) => k > q.keyboard.lit.at(-1)! && !q.targets.includes(k));

  it.each([
    ['T12.3', 2, 'major'],
    ['T12.4', 2, 'minor'],
    ['T12.5', 2, 'dim'],
    ['T12.6', 2, 'aug'],
    ['T12.7', 3, 'a symbol of another material'],
  ] as const)(
    'Monte o acorde, %s level %i (%s): silent keys, then the attempt and the right chord, each at once',
    async (part, level, _name) => {
      for (const given of ['right', 'one alone', 'one and a wrong one', 'both wrong', 'one too many'] as const) {
        const { questions } = serve(part, level, (q) => q.kind === 'find' && q.prompt.type === 'chord', evidenced);
        const q = questions[0] as Find;
        if (q.prompt.type !== 'chord') throw new Error('chord');
        const root = midiOf(q.prompt.from);
        const [third, fifth] = over(root, q.prompt.symbol.mark);
        const user = userEvent.setup();
        sounds.playSound.mockClear();
        renderAt(`/student/trail/part/${part}/play`);
        await screen.findByRole('region', { name: ptBR.round.answersRegion });
        const [w1, w2] = wrongKeys(q) as [number, number];
        const [keys, result] = {
          right: [[fifth, third], 'correct'],
          'one alone': [[third], 'partial'],
          'one and a wrong one': [[third, w1], 'partial'],
          'both wrong': [[w1, w2], 'wrong'],
          'one too many': [[third, fifth, w1], 'wrong'],
        }[given] as [number[], string];
        await tapKeys(user, keys);
        await settle();
        expect(sounds.playSound, given).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: ptBR.sequence.ready }));
        expect(await screen.findByRole('status'), given).toHaveAttribute('data-result', result);
        const right = [[root, third, fifth]];
        const expected = given === 'right' ? [right] : [[sorted(root, ...keys)], right];
        await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(expected.length));
        await settle();
        expect(calls(), given).toEqual(expected);
        expect(await listenAgain(user), given).toEqual([right]);
        expect(playKey).not.toHaveBeenCalled();
        cleanup();
      }
    },
    20_000,
  );

  it('TR54, any octave over the bass: the notes sound where they were tapped, the bass the lowest', async () => {
    for (const given of ['right', 'one and a wrong one', 'both wrong'] as const) {
      const { questions } = serve(
        'T12.8',
        3,
        // a note with two keys on the keyboard
        (q) => q.kind === 'find' && q.prompt.type === 'chord' && Boolean(q.prompt.anyOctave) && q.targets.length > 2,
        evidenced,
      );
      const q = questions[0] as Find;
      if (q.prompt.type !== 'chord') throw new Error('chord');
      const bass = midiOf(q.prompt.from);
      const { root, mark } = q.prompt.symbol;
      const rootKey = midiOf(pitchedNote(root.letter, 4, { none: 0, natural: 0, sharp: 1, flat: -1 }[root.sign] as 0));
      const classes = [rootKey, ...over(rootKey, mark)].map((k) => k % 12).filter((c) => c !== bass % 12);
      const user = userEvent.setup();
      sounds.playSound.mockClear();
      renderAt('/student/trail/part/T12.8/play');
      await screen.findByRole('region', { name: ptBR.round.answersRegion });
      const board = [...document.querySelectorAll('button[data-midi]')].map((b) => Number(b.getAttribute('data-midi')));
      // the highest key of each: never the ones the answer would show by itself
      const [one, two] = classes.map((c) => Math.max(...board.filter((k) => k % 12 === c))) as [number, number];
      const lowestTwo = Math.min(...board.filter((k) => k > bass && k % 12 === two % 12));
      const lowestOne = Math.min(...board.filter((k) => k > bass && k % 12 === one % 12));
      const [w1, w2] = wrongKeys(q) as [number, number];
      const [keys, result, shown] = {
        right: [[one, two], 'correct', [bass, one, two]],
        'one and a wrong one': [[one, w1], 'partial', [bass, one, lowestTwo]],
        'both wrong': [[w1, w2], 'wrong', [bass, lowestOne, lowestTwo]],
      }[given] as [number[], string, number[]];
      await tapKeys(user, keys);
      await user.click(screen.getByRole('button', { name: ptBR.sequence.ready }));
      expect(await screen.findByRole('status'), given).toHaveAttribute('data-result', result);
      const right = [sorted(...shown)];
      const expected = given === 'right' ? [right] : [[sorted(bass, ...keys)], right];
      await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(expected.length));
      await settle();
      expect(calls(), given).toEqual(expected);
      cleanup();
    }
  }, 20_000);

  it('TR58, by ear: the root and then the chord; silent keys; then the attempt and the right chord', async () => {
    for (const given of ['right', 'one and a wrong one', 'both wrong'] as const) {
      const { questions } = serve('T12.9', 2, (q) => q.kind === 'find' && q.prompt.type === 'heardChord', evidenced);
      const q = questions[0] as Find;
      const root = q.keyboard.lit.at(-1)!;
      const user = userEvent.setup();
      sounds.playSound.mockClear();
      renderAt('/student/trail/part/T12.9/play');
      await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1), { timeout: 3000 });
      const [first, ...chord] = calls()[0]!;
      expect(first).toEqual([root]);
      const [low, third, fifth] = chord.flat() as [number, number, number];
      expect(low).toBe(root);
      expect(Object.values(SHAPE)).toContainEqual([third - root, fifth - root]);
      await vi.waitFor(() => expect(screen.queryByText(ptBR.listen.hearToTheEnd)).toBeNull());
      sounds.playSound.mockClear();
      const [w1, w2] = wrongKeys(q) as [number, number];
      const [keys, result] = {
        right: [[third, fifth], 'correct'],
        'one and a wrong one': [[fifth, w1], 'partial'],
        'both wrong': [[w1, w2], 'wrong'],
      }[given] as [number[], string];
      await tapKeys(user, keys);
      await settle();
      expect(sounds.playSound).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: ptBR.sequence.ready }));
      expect(await screen.findByRole('status'), given).toHaveAttribute('data-result', result);
      const right = [[root, third, fifth]];
      const expected = given === 'right' ? [right] : [[sorted(root, ...keys)], right];
      await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(expected.length));
      await settle();
      expect(calls(), given).toEqual(expected);
      cleanup();
    }
  }, 20_000);

  it.each(['treble', 'bass'] as const)(
    'Ponha na pauta (TR43, %s): silent until "Pronto", then the right chord at once, whatever was written',
    async (clef) => {
      for (const given of ['right', 'one wrong sign', 'both wrong'] as const) {
        const { questions } = serve(
          'T12.7',
          4,
          (q) => q.kind === 'place' && q.prompt.type === 'chord' && (q.clefSign ?? 'treble') === clef,
          evidenced,
        );
        const q = questions[0] as PlaceQuestion;
        if (q.prompt.type !== 'chord') throw new Error('chord');
        const ALTER = { none: 0, natural: 0, sharp: 1, flat: -1 } as const;
        const root = midiOf(noteAtStep(q.context!.step, clef)) + ALTER[q.context!.sign];
        const answer = rightAnswerOf(q);
        if (!('notes' in answer)) throw new Error('notes');
        const other = (sign: string) => (sign === 'sharp' ? 'flat' : 'sharp');
        const notes = answer.notes.map((n, i) =>
          given === 'right' || (given === 'one wrong sign' && i === 0) ? n : { ...n, sign: other(n.sign) as 'sharp' },
        );
        const user = userEvent.setup();
        sounds.playSound.mockClear();
        renderAt('/student/trail/part/T12.7/play');
        await screen.findByRole('region', { name: ptBR.round.answersRegion });
        for (const [i, { step, sign }] of notes.entries()) {
          await user.click(
            screen.getByRole('button', { name: ptBR.chord.write.note.replace('{{number}}', String(i + 1)) }),
          );
          const word = ptBR.pitch.words[sign === 'none' ? 'noSign' : sign];
          await user.click(screen.getByRole('button', { name: new RegExp(`^${word}$`) }));
          const passed = notes.slice(0, i).filter((n) => n.step < step).length;
          for (let at = q.minStep; at <= step - passed; at++)
            await user.click(screen.getByRole('button', { name: ptBR.staff.write.up }));
        }
        expect(sounds.playSound).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: ptBR.staff.write.ready }));
        const result = { right: 'correct', 'one wrong sign': 'partial', 'both wrong': 'wrong' }[given];
        expect(await screen.findByRole('status'), given).toHaveAttribute('data-result', result);
        await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1));
        await settle();
        const right = [[[root, ...over(root, q.prompt.symbol.mark)]]];
        expect(calls(), given).toEqual(right);
        expect(await listenAgain(user), given).toEqual(right);
        cleanup();
      }
    },
    20_000,
  );

  type Chord = Extract<TrailQuestion, { kind: 'chord' }>;
  /** Opens the round, answers the first question and says what its feedback offers to hear. */
  const answerOption = async (part: string, index: number) => {
    const user = userEvent.setup();
    sounds.playSound.mockClear();
    renderAt(`/student/trail/part/${part}/play`);
    const region = await screen.findByRole('region', { name: ptBR.round.answersRegion });
    await settle();
    expect(sounds.playSound).not.toHaveBeenCalled();
    await user.click(within(region).getAllByRole('button')[index]!);
    await confirmIfAsked(user);
    const feedback = await screen.findByRole('status');
    return { user, feedback };
  };

  it('Relâmpago on a staff (TR48, TR49): nothing before the answer; right or wrong, the written notes at once', async () => {
    for (const right of [true, false]) {
      const { questions } = serve('T12.8', 1, (q) => q.kind === 'chord' && q.visual?.type === 'staff', evidenced);
      const q = questions[0] as Chord;
      if (q.visual?.type !== 'staff') throw new Error('staff');
      const written = sorted(...q.visual.notes.map((n) => midiOf(n)));
      const { user, feedback } = await answerOption('T12.8', right ? q.correctIndex : q.correctIndex === 0 ? 1 : 0);
      expect(feedback).toHaveAttribute('data-result', right ? 'correct' : 'wrong');
      expect(await listenAgain(user)).toEqual([[written]]);
      cleanup();
    }
  });

  it('TR71: the symbol explained sounds; the one nobody explained offers no sound at all', async () => {
    for (const context of ['threeNotes', 'unexplained'] as const) {
      const { questions } = serve(
        'T12.7',
        3,
        (q) =>
          q.kind === 'chord' &&
          q.context === context &&
          q.visual?.type === 'symbol' &&
          ['dim', 'degree'].includes(q.visual.symbol.mark),
        evidenced,
      );
      const q = questions[0] as Chord;
      const { user, feedback } = await answerOption('T12.7', q.correctIndex === 0 ? 1 : 0);
      if (context === 'unexplained') {
        expect(within(feedback).queryByRole('button', { name: ptBR.round.listenNote })).toBeNull();
        await settle();
        expect(sounds.playSound).not.toHaveBeenCalled();
      } else {
        const [[keys]] = (await listenAgain(user)) as [[number[]]];
        expect([keys[1]! - keys[0]!, keys[2]! - keys[0]!]).toEqual(SHAPE.dim);
      }
      cleanup();
    }
  });

  it.each([
    ['T12.5', 2, 'spellTriad'],
    ['T12.7', 2, 'changeTriad'],
  ] as const)(
    'Monte a sequência, %s level %i (%s): the right chord, one note at a time, upwards',
    async (part, level, ask) => {
      for (const given of ['correct', 'partial', 'wrong'] as const) {
        const { questions } = serve(part, level, (q) => q.kind === 'scaleSequence' && q.ask === ask, evidenced);
        const q = questions[0] as Extract<TrailQuestion, { kind: 'scaleSequence' }>;
        // the row sent, found by the grade: all right, one of the two, none
        const bank = q.bank.map((_, i) => i);
        const order = bank
          .flatMap((a) => bank.map((b) => [a, b]))
          .find((o) => o.every((x, i) => x !== q.filled?.[i]) && gradeAnswer(q, { order: o }).result === given);
        // a triad that changes by one note keeps the other: that right answer leaves it where it is
        const row = order ?? [...q.answer];
        sounds.playSound.mockClear();
        renderAt(`/student/trail/part/${part}/play`);
        if (q.filled) {
          const user = userEvent.setup();
          const places = await screen.findByRole('list', { name: ptBR.sequence.places });
          const empty = q.slots.flatMap((slot, i) => (slot === null ? [i] : []));
          for (const [i, item] of row.entries())
            if (item !== q.filled[i])
              await user.click(within(within(places).getAllByRole('listitem')[empty[i]!]!).getByRole('button'));
        }
        const changed = row.filter((item, i) => item !== q.filled?.[i]);
        expect(await spell(q, changed)).toHaveAttribute('data-result', given);
        const heard = calls();
        expect(heard).toHaveLength(1);
        expect(heard[0]!.every((attack) => attack.length === 1)).toBe(true);
        const [root, third, fifth] = heard[0]!.flat() as [number, number, number];
        const { letter, sign } = q.chord!.root;
        expect(root % 12).toBe(
          midiOf(pitchedNote(letter, 4, { none: 0, natural: 0, sharp: 1, flat: -1 }[sign] as 0)) % 12,
        );
        expect([third, fifth]).toEqual(over(root, q.chord!.mark));
        cleanup();
      }
    },
    20_000,
  );

  it.each([
    ['T12.9', 1, 'triadQuality'],
    ['T12.9', 3, 'triadState'],
    ['T12.9', 3, 'whichInversion'],
    ['T12.10', 2, 'chordOfBar'],
  ] as const)(
    'Ouça e responda, %s level %i (%s): the sounds of the question; after a mistake, the same ones again',
    async (part, level, prompt) => {
      const { questions } = serve(part, level, (q) => q.kind === 'listen' && q.prompt === prompt, evidenced);
      const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
      const user = userEvent.setup();
      renderAt(`/student/trail/part/${part}/play`);
      const stored = q.sounds.map(attacksOf);
      await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(stored.length), SOUNDS_PLAYED);
      expect(calls()).toEqual(stored);
      // every chord heard is a triad of the table, in one of its three states
      const states = Object.values(SHAPE).flatMap(([t, f]) => [
        [t, f],
        [f - t, 12 - t],
        [12 - f, 12 - f + t],
      ]);
      for (const chord of stored.flat().filter((attack) => attack.length === 3))
        expect(states).toContainEqual([chord[1]! - chord[0]!, chord[2]! - chord[0]!]);
      await vi.waitFor(() => expect(screen.queryByText(ptBR.listen.hearToTheEnd)).toBeNull(), SOUNDS_PLAYED);
      const region = screen.getByRole('region', { name: ptBR.round.answersRegion });
      const wrong = q.correctIndex === 0 ? 1 : 0;
      await user.click(within(region).getAllByRole('button')[wrong]!);
      await confirmIfAsked(user);
      expect(await screen.findByRole('status')).toHaveAttribute('data-result', 'wrong');
      sounds.playSound.mockClear();
      await user.click(
        within(screen.getByRole('status')).getAllByRole('button', { name: new RegExp(`^${ptBR.round.listen}`) })[0]!,
      );
      await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(stored.length), SOUNDS_PLAYED);
      expect(calls()).toEqual(stored);
    },
    20_000,
  );
});
