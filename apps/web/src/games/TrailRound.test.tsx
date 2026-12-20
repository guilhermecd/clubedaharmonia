import {
  type PlaceQuestion,
  type TrailAnswer,
  type TrailQuestion,
  drawTrailRound,
  drawTrailRoundV2,
  gradeAnswer,
  hasOptions,
} from '@clube/games';
import { ptBR } from '@clube/i18n';
import { stemOf, whiteKeyNote } from '@clube/theory';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { settings } from '../settings/settings';
import { fakeApiRoutes, renderAt } from '../testing/render';

vi.mock('../audio/piano', () => ({
  playNote: vi.fn(async () => {}),
  playKey: vi.fn(async () => {}),
  preloadPiano: vi.fn(),
}));
const sounds = vi.hoisted(() => ({
  isSoundOn: vi.fn(() => true),
  soundLength: vi.fn(() => 0),
  playSound: vi.fn(async (_sound: unknown) => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(async () => {}),
}));
vi.mock('../audio/sounds', () => sounds);
vi.mock('../components/molecules/staff-drawing', () => ({ drawStaff: vi.fn(async () => {}), staffHeight: () => 84 }));

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };
const NAMES: Record<string, string> = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
const SESSION = '33333333-3333-4333-8333-333333333333';
const ANSWERS = `POST /games/sessions/${SESSION}/answers`;

/** What the API sends for a question: no answer in it (like the API's questionDto). */
function dto(q: TrailQuestion) {
  const pitched = (p: { note: { letter: string; accidental: number }; octave: number }) => ({
    letter: p.note.letter,
    accidental: p.note.accidental,
    octave: p.octave,
  });
  const keyboard = (k: {
    first: Parameters<typeof pitched>[0];
    whiteKeys: number;
    labels: boolean;
    lit: readonly number[];
  }) => ({
    ...k,
    first: pitched(k.first),
  });
  const names = (letters: readonly string[]) => letters.map((letter) => ({ letter, accidental: 0 }));
  if (q.kind === 'find') {
    const p = q.prompt;
    const prompt =
      p.type === 'staff'
        ? { ...p, note: pitched(p.note) }
        : p.type === 'staffPair'
          ? { ...p, notes: p.notes.map(pitched) }
          : p;
    return { kind: q.kind, index: q.index, keyboard: keyboard(q.keyboard), prompt, taps: q.taps };
  }
  if (q.kind === 'staff')
    return { kind: q.kind, index: q.index, note: pitched(q.note), clefSign: q.clefSign, options: names(q.options) };
  if (q.kind === 'spot') {
    const { kind, index, clefSign } = q;
    return { kind, index, clefSign, cards: q.options.map((c) => ({ note: pitched(c.note), letter: c.letter })) };
  }
  if (q.kind === 'stemSpot') {
    const { kind, index } = q;
    return { kind, index, stemCards: q.options.map((c) => ({ note: pitched(c.note), stem: c.stem })) };
  }
  if (q.kind === 'sameNote') {
    return { kind: q.kind, index: q.index, note: pitched(q.note), staves: q.options.map(pitched) };
  }
  if (q.kind === 'pairs') {
    const { kind, index, names: written, partners } = q;
    const cards = (list: typeof q.cards) => list.map((c) => ({ ...c, note: pitched(c.note) }));
    return {
      kind,
      index,
      names: written,
      pairCards: cards(q.cards),
      ...(partners ? { partners: cards(partners) } : {}),
    };
  }
  if (q.kind === 'place') {
    const { kind, index, clefSign, start, minStep, maxStep, prompt: p } = q;
    const write = {
      ...p,
      ...('keyboard' in p ? { keyboard: keyboard(p.keyboard) } : {}),
      ...('reference' in p ? { reference: pitched(p.reference) } : {}),
    };
    return { kind, index, clefSign, start, minStep, maxStep, write };
  }
  if (q.kind === 'staffText') {
    const { kind, index, ask, clef, clefSign, place, letter } = q;
    return { kind, index, ask, clef, clefSign, place, letter, notes: q.notes.map(pitched), choices: q.options };
  }
  if (q.kind === 'keyChoice') {
    const { kind, index, ask, letter } = q;
    return { kind, index, ask, letter, keyboard: keyboard(q.keyboard), choices: q.options };
  }
  if (q.kind === 'listen') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.prompt,
      sounds: q.sounds,
      answers: q.options.map((o) =>
        o.kind === 'contour'
          ? { kind: o.kind, heights: o.value }
          : o.kind === 'bars'
            ? { kind: o.kind, lengths: o.value }
            : o.kind === 'names'
              ? { kind: o.kind, letters: o.value }
              : o.kind === 'staff'
                ? { kind: o.kind, notes: o.value.map(pitched) }
                : { kind: o.kind, value: o.value },
      ),
      ...(q.instrument ? { instrument: q.instrument } : {}),
      ...(q.startLetter ? { startLetter: q.startLetter } : {}),
      ...(q.melodyKeys ? { melodyKeys: q.melodyKeys } : {}),
      ...(q.soundRequired ? { soundRequired: true } : {}),
      ...(q.evenTiming ? { evenTiming: true } : {}),
      ...(q.reference ? { reference: true } : {}),
      ...(q.transfer ? { transfer: true } : {}),
      ...(q.choose ? { choose: q.choose } : {}),
      ...(q.confirm ? { confirm: true } : {}),
    };
  }
  if (q.kind === 'sequence') {
    const { kind, index, clefSign, notes, cards } = q;
    return { kind, index, clefSign, notes: notes.map(pitched), names: cards };
  }
  if (q.kind === 'keySequence') {
    const { kind, index, clefSign, notes } = q;
    return { kind, index, clefSign, notes: notes.map(pitched), keyboard: keyboard(q.keyboard) };
  }
  if (q.kind === 'statement') return { kind: q.kind, index: q.index, statements: q.options };
  if (q.kind === 'soundSequence') {
    const { answer: _answer, ...rest } = q;
    return rest;
  }
  const st = q.stimulus;
  return {
    kind: q.kind,
    index: q.index,
    options: names(q.options),
    stimulus:
      st.type === 'key'
        ? { type: st.type, keyboard: keyboard(st.keyboard) }
        : st.type === 'gap'
          ? { type: st.type, sequence: st.sequence.map((l) => l ?? '') }
          : st,
  };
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
  while (!fits(draw(substage, level, seed)[0]!)) seed++;
  const questions = draw(substage, level, seed);
  const sent: unknown[] = [];
  fakeApiRoutes({
    'POST /trail/rounds': [
      200,
      { sessionId: SESSION, stage: 'T2', substage, game: 'find', level, levels: 3, questions: questions.map(dto) },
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

const finds = (type: string) => (q: TrailQuestion) => q.kind === 'find' && q.prompt.type === type;
const asks = (ask: string) => (q: TrailQuestion) =>
  q.kind === 'listen' ? q.prompt === ask : (q.kind === 'staffText' || q.kind === 'keyChoice') && q.ask === ask;

describe('trail round on the keyboard', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
  });

  it('"Toque todos os Dós": the answer goes with the last tap; some of the Dós is ~', async () => {
    const { questions, sent } = serve('T2.6', 1, (q) => finds('allNotes')(q) && 'taps' in q && q.taps === 2);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'find' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.6/play');
    expect(await screen.findByRole('heading', { name: 'Toque todos os Dós' })).toBeInTheDocument();
    const keys = within(screen.getByRole('group', { name: 'Teclado com 15 teclas brancas' }));
    const whites = keys.getAllByRole('button', { name: /^Tecla branca/ });
    expect(whites).toHaveLength(15);

    // the first Dó: nothing is sent yet
    const firstC = whites.find((k) => k.dataset.midi === String(q.targets[0]))!;
    await user.click(firstC);
    expect(sent).toHaveLength(0);
    expect(screen.getByText('Falta 1 tecla.')).toBeInTheDocument();
    // a key next to it: the answer goes, with both taps
    await user.click(whites.find((k) => k.dataset.midi === String(q.targets[0]! + 2))!);
    expect(sent).toEqual([{ position: 0, keys: [q.targets[0], q.targets[0]! + 2], timeMs: expect.any(Number) }]);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'Quase! Faltou 1 Dó.' })).toBeInTheDocument();
    expect(feedback).toHaveAttribute('data-result', 'partial');
  });

  it('a black key on a note question is wrong, with the sentence of the sheet', async () => {
    serve('T2.3', 3, finds('note'));
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.3/play');
    await screen.findByRole('heading', { name: /^Toque o / });
    await user.click(screen.getByRole('button', { name: 'Tecla preta 1' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent('Essa tecla preta ainda não tem nome. Procure entre as brancas.');
  });

  it('T2.3 level 1 writes the names on the keys in the first questions', async () => {
    serve('T2.3', 1, finds('note'));
    renderAt('/student/trail/part/T2.3/play');
    await screen.findByRole('heading', { name: /^Toque o / });
    expect(screen.getByRole('button', { name: 'Tecla Mi' })).toBeInTheDocument();
    expect(screen.getByText('Toda tecla tocada soa.')).toBeInTheDocument();
  });

  it('T2.4: a lit key and 4 names; T2.5: only text', async () => {
    serve('T2.4', 1, (q) => q.kind === 'name');
    renderAt('/student/trail/part/T2.4/play');
    expect(await screen.findByRole('heading', { name: 'Que nota é esta?' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Teclado com 7 teclas brancas e uma tecla acesa' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^(Dó|Ré|Mi|Fá|Sol|Lá|Si)$/ })).toHaveLength(4);
    cleanup();

    const { questions } = serve('T2.5', 2, (q) => q.kind === 'name' && q.stimulus.type !== 'between');
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.5/play');
    const q = questions[0] as Extract<TrailQuestion, { kind: 'name' }>;
    expect(await screen.findByRole('heading', { name: /^Que nota vem (antes|depois) do / })).toBeInTheDocument();
    await user.keyboard(String(q.correctIndex + 1));
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: /^Isso! É o / })).toBeInTheDocument();
    // after the answer, the two names light up on the keyboard
    expect(screen.getByRole('img', { name: /acesos no teclado$/ })).toBeInTheDocument();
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

  it('counts: the black keys of a lit group, and the Dós of a keyboard that fits the screen', async () => {
    const group = serve('T2.1', 1, asks('countBlacks')).questions[0] as Extract<TrailQuestion, { kind: 'keyChoice' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.1/play');
    expect(await screen.findByRole('heading', { name: 'Quantas pretas tem este grupo?' })).toBeInTheDocument();
    // the game of the part in the bar, the same in the whole round
    expect(screen.getByText('Ache no instrumento')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: String(group.keyboard.lit.length) }));
    expect(await screen.findByRole('heading', { name: /^Isso! (Duas|Três) pretas juntas\.$/ })).toBeInTheDocument();
    cleanup();

    const dos = serve('T2.6', 1, asks('countNotes')).questions[0] as Extract<TrailQuestion, { kind: 'keyChoice' }>;
    renderAt('/student/trail/part/T2.6/play');
    expect(await screen.findByRole('heading', { name: 'Quantos Dós tem este teclado?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: dos.options[1 - dos.correctIndex]! }));
    const right = dos.options[dos.correctIndex]!;
    expect(await screen.findByRole('heading', { name: `São ${right} Dós.` })).toBeInTheDocument();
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
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent('O Dó é a branca logo antes do grupo de 2. A certa vem logo depois dele.');
    expect(feedback).not.toHaveTextContent('Ré');
    expect(questions[0]!.kind).toBe('find');
    cleanup();

    serve('T2.2', 1, asks('isKey'));
    renderAt('/student/trail/part/T2.2/play');
    expect(await screen.findByRole('heading', { name: 'Esta tecla é o Dó?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sim' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Não' })).toBeInTheDocument();
  });

  it('"mora entre": on the keyboard to tap, and as a name with the Si → Dó turn', async () => {
    const { questions } = serve('T2.3', 3, finds('between'));
    const q = questions[0] as Extract<TrailQuestion, { kind: 'find' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.3/play');
    expect(
      await screen.findByRole('heading', { name: /^Toque a nota que mora entre o .+ e o .+$/ }),
    ).toBeInTheDocument();
    const key = screen
      .getAllByRole('button', { name: /^Tecla branca/ })
      .find((k) => k.dataset.midi === String(q.targets[0]))!;
    await user.click(key);
    expect(await screen.findByRole('heading', { name: /^Isso! É o / })).toBeInTheDocument();
    expect(whiteKeyNote(q.targets[0]!)).toBeDefined();
    cleanup();

    const round = serve(
      'T2.5',
      2,
      (x) => x.kind === 'name' && x.stimulus.type === 'between' && x.options[x.correctIndex] === 'C',
    );
    renderAt('/student/trail/part/T2.5/play');
    expect(await screen.findByRole('heading', { name: 'Que nota mora entre o Si e o Ré?' })).toBeInTheDocument();
    await user.keyboard(String((round.questions[0] as Extract<TrailQuestion, { kind: 'name' }>).correctIndex + 1));
    expect(await screen.findByRole('status')).toHaveTextContent('Entre o Si e o Ré mora o Dó.');
  });
});

describe('Ouça e responda', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.removeItem('clube.volumeChecked');
    sounds.playSound.mockClear();
  });

  it('asks "Você está ouvindo?" once, then plays Som 1 and Som 2 on their own', async () => {
    const { questions } = serve('T1.2', 1, (q) => asks('lower')(q) || asks('higher')(q));
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2/play');
    expect(await screen.findByRole('heading', { name: 'Você está ouvindo?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Não ouvi' }));
    expect(screen.getByRole('status')).toHaveTextContent('Aumente o volume');
    await user.click(screen.getByRole('button', { name: 'Sim, estou ouvindo' }));
    expect(localStorage.getItem('clube.volumeChecked')).toBe('1');

    expect(await screen.findByRole('heading', { name: /^Qual som é mais (agudo|grave)\?$/ })).toBeInTheDocument();
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(2), { timeout: 3000 });
    expect(sounds.playSound.mock.calls.map((c) => c[0])).toEqual(q.sounds);
    // any sound plays again
    await user.click(screen.getByRole('button', { name: 'Ouvir o Som 2' }));
    expect(sounds.playSound).toHaveBeenCalledTimes(3);

    await user.click(screen.getAllByRole('button', { name: /^Som [12]$/ })[q.correctIndex]!);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
    expect(feedback).toHaveTextContent(`O Som ${q.correctIndex + 1} é mais`);
  });

  it.each(['answering', 'leaving'])('%s in the gap between two sounds: the second one never plays', async (how) => {
    localStorage.setItem('clube.volumeChecked', '1');
    serve('T1.2', 1, (q) => asks('lower')(q) || asks('higher')(q));
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2/play');
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(1));
    if (how === 'answering') await user.keyboard('1');
    else cleanup();
    // longer than the gap (half a second)
    await new Promise((r) => setTimeout(r, 800));
    expect(sounds.playSound).toHaveBeenCalledTimes(1);
  });

  it('T1.6: instruments as figure and name', async () => {
    localStorage.setItem('clube.volumeChecked', '1');
    serve('T1.6', 4, asks('instrument'));
    renderAt('/student/trail/part/T1.6/play');
    expect(await screen.findByRole('heading', { name: 'Que instrumento é este?' })).toBeInTheDocument();
    const answers = screen.getByRole('region', { name: 'Respostas' });
    expect(within(answers).getAllByRole('button')).toHaveLength(4);
    expect(within(answers).getAllByRole('button')[0]!.querySelector('svg')).not.toBeNull();
  });

  it('T1.3: the same question with arrows, the words under them', async () => {
    localStorage.setItem('clube.volumeChecked', '1');
    const arrows = (q: TrailQuestion) => q.kind === 'listen' && q.options[0]!.kind === 'arrow';
    const q = serve('T1.3', 3, arrows).questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.3/play');
    expect(await screen.findByRole('heading', { name: 'O som subiu ou desceu?' })).toBeInTheDocument();
    const answers = within(screen.getByRole('region', { name: 'Respostas' })).getAllByRole('button');
    expect(answers.map((b) => b.textContent)).toEqual([
      expect.stringContaining('Subiu'),
      expect.stringContaining('Desceu'),
      expect.stringContaining('Ficou igual'),
    ]);
    for (const b of answers) expect(b.querySelector('svg')).not.toBeNull();
    await user.click(answers[q.correctIndex]!);
    expect(await screen.findByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
  });

  it('every sound question has its words: no key without a text, before or after the answer', async () => {
    localStorage.setItem('clube.volumeChecked', '1');
    const parts = [
      ...[1].map((l) => ['T1.1', l] as const),
      ...[1, 5, 6].map((l) => ['T1.2', l] as const),
      ...[1, 4].map((l) => ['T1.3', l] as const),
      ...[1, 4].map((l) => ['T1.4', l] as const),
      ...[1, 3].map((l) => ['T1.5', l] as const),
      ...[4].map((l) => ['T1.6', l] as const),
    ];
    const prompts = new Set(
      parts.flatMap(([id, level]) =>
        Array.from({ length: 20 }, (_, i) => drawTrailRound(id, level, i + 1)).flatMap((round) =>
          round.map((q) => (q.kind === 'listen' ? `${id}|${level}|${q.prompt}` : '')),
        ),
      ),
    );
    expect(prompts.size).toBeGreaterThan(25);
    for (const entry of prompts) {
      const [id, level, prompt] = entry.split('|') as [string, string, string];
      const q = serve(id, Number(level), asks(prompt)).questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
      renderAt(`/student/trail/part/${id}/play`);
      const answers = await screen.findByRole('region', { name: 'Respostas' });
      expect(document.body.textContent, entry).not.toMatch(/listen\.|\{\{/);
      await userEvent.setup().click(within(answers).getAllByRole('button')[q.correctIndex]!);
      const feedback = await screen.findByRole('status');
      expect(feedback.textContent, entry).toMatch(/Isso!/);
      expect(feedback.textContent, entry).not.toMatch(/listen\.|\{\{|undefined/);
      cleanup();
    }
  }, 60_000);

  it('T2.7: after a mistake the melody plays again with its keys lit on a keyboard', async () => {
    localStorage.setItem('clube.volumeChecked', '1');
    const { questions } = serve('T2.7', 1);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.7/play');
    await screen.findByRole('heading', { name: 'A melodia subiu ou desceu?' });
    await user.keyboard(String(((q.correctIndex + 1) % 2) + 1));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent('Ouça de novo: as teclas acendem.');
    expect(screen.getByRole('img', { name: 'As teclas da melodia, acendendo uma de cada vez' })).toBeInTheDocument();
  });
});

/** The words of a sentence of CC (`shaker.b`). */
const sentenceOf = (id: string) => {
  const [pair, side] = id.split('.') as [keyof typeof ptBR.statements, 'a' | 'b'];
  return ptBR.statements[pair][side];
};

describe('T1 v2.0', () => {
  const v2 = (substage: string, level: number, seed: number) =>
    drawTrailRoundV2(substage, level, seed).map((d) => d.question);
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
    await vi.waitFor(() => expect(options[0]).toBeEnabled());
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
    await vi.waitFor(() => expect(options[0]).toBeEnabled());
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
    await vi.waitFor(() => expect(options[0]).toBeEnabled());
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
    await vi.waitFor(() => expect(keys[0]).not.toHaveAttribute('aria-disabled', 'true'));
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
    expect(
      await screen.findByRole('img', { name: 'Na pauta, a nota pedida e a nota que você tocou' }),
    ).toBeInTheDocument();
    cleanup();

    const again = await answerFirst('T3.6', 1, false, finds('staff'));
    await again.user.click(screen.getByRole('button', { name: 'Tecla preta 1' }));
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

  it('T4.3 "Em que linha suplementar…?": 4 places, counted from the staff', async () => {
    await answerFirst('T4.3', 1, false, asks('whichLedger'));
    expect(screen.getByRole('heading', { name: 'Em que linha suplementar está a nota?' })).toBeInTheDocument();
    for (const name of [/1ª em cima/, /2ª em cima/, /1ª embaixo/, /2ª embaixo/]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    expect(await screen.findByText('Conte as linhas pequenas a partir da pauta.')).toBeInTheDocument();
  });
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

  it('T4.6: the Dó central is marked on the keyboard, and said to screen readers', async () => {
    await open('T4.6', 1, (q) => q.kind === 'place' && q.prompt.type === 'key');
    expect(screen.getByRole('heading', { name: 'Ponha a nota desta tecla' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /O Dó central é a \dª, e a tecla acesa é a \dª/ })).toBeInTheDocument();
    expect(document.querySelectorAll('[data-middle-c]')).toHaveLength(1);
    expect(document.querySelector('[data-midi="60"] [data-middle-c]')).toBeInTheDocument();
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

  it('T4.8 Ache o erro: says the mistake of the stem, its way or its side', async () => {
    for (const way of [true, false]) {
      const wrong = (q: TrailQuestion) => {
        if (q.kind !== 'stemSpot') return false;
        const { note, stem } = q.options[q.correctIndex]!;
        return (stemOf(note, 'treble').direction !== stem.direction) === way;
      };
      const { q, user } = await open('T4.8', 1, wrong);
      if (q.kind !== 'stemSpot') throw new Error('stemSpot');
      await user.click(screen.getByRole('button', { name: new RegExp(`Cartão ${q.correctIndex + 1}:`) }));
      const feedback = await screen.findByRole('status');
      expect(feedback).toHaveTextContent('Isso!');
      expect(feedback).toHaveTextContent(
        way ? /A nota está (abaixo|acima) da 3ª linha: a haste vai/ : /Haste para (cima|baixo) fica do lado/,
      );
      cleanup();
    }
  });

  it('T4.8: the missing stem is said only after the answer', async () => {
    const asks = (q: TrailQuestion) => q.kind === 'staffText' && q.ask === 'stemDirection';
    const { q, user } = await open('T4.8', 1, asks);
    if (q.kind !== 'staffText') throw new Error('staffText');
    expect(screen.getByRole('img', { name: 'Uma nota na pauta, sem haste' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: q.correctIndex === 0 ? /Para baixo/ : /Para cima/ }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent(q.correctIndex === 0 ? 'Vai para cima.' : 'Vai para baixo.');
    expect(screen.getByRole('img', { name: 'Uma nota na pauta, com a haste certa' })).toBeInTheDocument();
  });

  const isSequence = (q: TrailQuestion) => q.kind === 'sequence';
  const card = (letter: string) =>
    within(screen.getByRole('group', { name: 'Nomes para escolher' })).getByRole('button', { name: NAMES[letter]! });

  it('T4.7 Monte a sequência: fills the places in order, gives a card back, and sends the names', async () => {
    const { q, sent, user } = await open('T4.7', 2, isSequence);
    if (q.kind !== 'sequence') throw new Error('sequence');
    expect(screen.getByRole('heading', { name: 'Monte a sequência' })).toBeInTheDocument();
    const ready = screen.getByRole('button', { name: 'Pronto' });
    const [a, b, c, d] = q.answer as [string, string, string, string];
    await user.click(card(b));
    await user.click(card(a));
    expect(card(a)).toBeDisabled();
    expect(ready).toBeDisabled();
    // the 1st place gives its card back, and is the next to fill
    await user.click(screen.getByRole('button', { name: `1ª casa: ${NAMES[b]}. Toque para tirar.` }));
    expect(card(b)).toBeEnabled();
    await user.click(card(b));
    await user.click(card(c));
    await user.click(card(d));
    // every place taken: the extra card has nowhere to go
    for (const name of q.cards) expect(card(name)).toBeDisabled();
    await user.click(ready);
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'partial');
    expect(feedback).toHaveTextContent('Quase! 2 de 4 certas.');
    expect(sent[0]).toMatchObject({ names: [b, a, c, d] });
    const places = within(screen.getByRole('list', { name: 'Sua sequência' })).getAllByRole('listitem');
    expect(places.map((li) => li.dataset.result)).toEqual(['wrong', 'wrong', 'correct', 'correct']);
    expect(places[0]).toHaveTextContent(`${NAMES[b]}erradoEra${NAMES[a]}`);
  });

  it('T4.7 Monte a sequência: all in order is right, and every note sounds', async () => {
    const { q, user } = await open('T4.7', 1, isSequence);
    if (q.kind !== 'sequence') throw new Error('sequence');
    for (const name of q.answer) await user.click(card(name));
    await user.click(screen.getByRole('button', { name: 'Pronto' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'correct');
    expect(feedback).toHaveTextContent('As 3 notas estão em ordem.');
    const { events } = sounds.playSound.mock.lastCall![0] as { events: unknown[] };
    expect(events).toHaveLength(3);
  });

  it('T4.7: another octave is a mistake, told with the clef; the Dó central has its mark', async () => {
    // the Ré on the 3rd line of the bass clef
    const { user } = await open(
      'T4.7',
      2,
      (q) => q.kind === 'find' && q.prompt.type === 'staff' && q.targets[0] === 50 && q.prompt.clefSign === 'bass',
    );
    expect(screen.getByRole('img', { name: /clave de fá/ })).toBeInTheDocument();
    expect(document.querySelector('[data-midi="60"] [data-middle-c]')).not.toBeNull();
    await user.click(document.querySelector('[data-midi="62"]')!);
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveAttribute('data-result', 'wrong');
    expect(feedback).toHaveTextContent('Você tocou o Ré de cima. A 3ª linha da clave de fá é o Ré de baixo.');
  });
});
