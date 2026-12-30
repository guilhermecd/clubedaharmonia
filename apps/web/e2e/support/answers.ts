import { ptBR } from '@clube/i18n';
import { type TrailAnswer, type TrailQuestion, rightAnswerOf } from '@clube/games';
import type { Page } from '@playwright/test';
import pg from 'pg';

/** The database of these tests (`apps/api/scripts/e2e-server.ts`). */
const DATABASE_URL = 'postgresql://clube:clube@localhost:5433/clube_web_test';

/** One query on the database of these tests. */
export async function query(sql: string, values: unknown[]): Promise<pg.QueryResult> {
  const db = new pg.Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    return await db.query(sql, values);
  } finally {
    await db.end();
  }
}

/** The right answers of a round. Only the database has them: the app never gets one before its answer. */
export async function rightAnswers(sessionId: string): Promise<{ question: TrailQuestion; answer: TrailAnswer }[]> {
  const { rows } = await query('select questions from game_sessions where id = $1', [sessionId]);
  const drawn = (rows as { questions: { question: TrailQuestion }[] }[])[0]!.questions;
  return drawn.map(({ question }) => {
    const answer = rightAnswerOf(question);
    // "toque qualquer Dó": as many keys as the question asks for
    // T2 v2.0 (R3): all of them, with "Pronto"
    if (question.kind === 'find' && 'keys' in answer && !question.multiSelect) {
      return { question, answer: { keys: answer.keys.slice(0, question.taps) } };
    }
    return { question, answer };
  });
}

/** Gives an answer on the screen, as a student does. */
export async function giveAnswer(page: Page, question: TrailQuestion, answer: TrailAnswer): Promise<void> {
  const answers = page.getByRole('region', { name: ptBR.round.answersRegion });
  // T2 v2.0 (A5): a numbered key on the keyboard, chosen in silence, then "Pronto"
  if ('optionIndex' in answer && question.kind === 'listen' && question.keyboard) {
    const option = question.options[answer.optionIndex]!;
    if (option.kind !== 'key') throw new Error('A5 answers with keys');
    await page.locator(`button[data-midi="${option.value}"]`).click();
    await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
  } else if ('optionIndex' in answer) {
    await answers.getByRole('button').nth(answer.optionIndex).click();
    // T1 v2.0: a sound question is chosen, then sent with "Pronto"
    // T6 (E4): the place of the bar is chosen, then sent with "Pronto"
    if ((question.kind === 'listen' || question.kind === 'meter') && question.confirm) {
      await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
    }
  } else if ('optionIndexes' in answer && question.kind === 'pitch') {
    // T9 (AC05): every affected note, then "Pronto"
    const group = answers.getByRole('group', { name: ptBR.keysig.asks.affectedNotes });
    for (const item of answer.optionIndexes) await group.getByRole('button').nth(item).click();
    await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
  } else if ('keySigns' in answer) {
    // T9 (AC31–AC36): each sign put with its button and moved from the middle line; or "Sem sinais"
    if (answer.keySigns.length === 0) await answers.getByRole('button', { name: ptBR.keysig.write.empty }).click();
    for (const sign of answer.keySigns) {
      await answers.getByRole('button', { name: ptBR.keysig.write[sign.sign] }).click();
      const moves = sign.step - 4;
      const arrow = answers.getByRole('button', { name: moves > 0 ? ptBR.keysig.write.up : ptBR.keysig.write.down });
      for (let i = 0; i < Math.abs(moves); i++) await arrow.click();
    }
    if (answer.keySigns.length > 0) await answers.getByRole('button', { name: ptBR.keysig.write.ready }).click();
  } else if ('notes' in answer && question.kind === 'place') {
    // T12 (TR43): each note over the root: its sign, then up from the lowest place, past the other note
    const others: number[] = [];
    for (const [i, { step, sign }] of answer.notes.entries()) {
      await answers.getByRole('button', { name: ptBR.chord.write.note.replace('{{number}}', String(i + 1)) }).click();
      await answers
        .getByRole('button', { name: ptBR.pitch.words[sign === 'none' ? 'noSign' : sign], exact: true })
        .click();
      const passed = others.filter((o) => o < step).length;
      const up = answers.getByRole('button', { name: ptBR.staff.write.up });
      for (let at = question.minStep; at <= step - passed; at++) await up.click();
      others.push(step);
    }
    await answers.getByRole('button', { name: ptBR.staff.write.ready }).click();
  } else if ('steps' in answer && question.kind === 'place') {
    // T9 (AC45): each note of the row moved from where the last one was put, then "Pronto"
    let at = question.start;
    for (const step of answer.steps) {
      const arrow = answers.getByRole('button', { name: step > at ? ptBR.staff.write.up : ptBR.staff.write.down });
      for (let i = 0; i < Math.abs(step - at); i++) await arrow.click();
      await answers.getByRole('button', { name: ptBR.keysig.place.put }).click();
      at = step;
    }
    await answers.getByRole('button', { name: ptBR.staff.write.ready }).click();
  } else if ('optionIndexes' in answer) {
    // T1 v2.0 (X2): the two together, then "Pronto"
    const group = answers.getByRole('group', { name: ptBR.listen.t1.chooseTwo });
    for (const item of answer.optionIndexes) await group.getByRole('button').nth(item).click();
    await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
  } else if ('order' in answer && question.kind === 'scaleSequence' && question.spelling) {
    // T8 (EM25): the sign, then the name, for each place; then "Pronto"
    // T12 (TR40): a row already filled: first the notes that change go out of their places
    const { filled } = question;
    const changed = answer.order.flatMap((item, i) => (item === filled?.[i] ? [] : [i]));
    const row = page.getByRole('list', { name: ptBR.sequence.places }).getByRole('listitem');
    const empty = question.slots.flatMap((slot, i) => (slot === null ? [i] : []));
    if (filled) for (const i of changed) await row.nth(empty[i]!).getByRole('button').click();
    for (const item of changed.map((i) => answer.order[i]!)) {
      const card = question.bank[item]!;
      if (card.kind !== 'name') throw new Error('EM25 has names');
      const { letter, accidental } = card.note.note;
      const sign =
        accidental > 0 ? ptBR.pitch.signs.sharp : accidental < 0 ? ptBR.pitch.signs.flat : ptBR.scale.sequence.noSign;
      await answers.getByRole('group', { name: ptBR.scale.sequence.signs }).getByRole('button', { name: sign }).click();
      await answers
        .getByRole('group', { name: ptBR.scale.sequence.letters })
        .getByRole('button')
        .nth('CDEFGAB'.indexOf(letter))
        .click();
    }
    await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
  } else if (
    'order' in answer &&
    (question.kind === 'soundSequence' ||
      question.kind === 'scaleSequence' ||
      question.kind === 'fill' ||
      question.kind === 'rhythmSequence' ||
      question.kind === 'pathSequence')
  ) {
    // T1 v2.0: a card (or an arrow) for each place, in order, then "Pronto"
    const group = answers.getByRole('group');
    for (const item of answer.order) await group.getByRole('button').nth(item).click();
    await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
  } else if ('keys' in answer) {
    for (const key of answer.keys) await answers.locator(`button[data-midi="${key}"]`).click();
    // Monte a sequência no teclado waits for "Pronto"
    // and so does a key chosen in silence (T3 v2.0)
    // and so does a path of notes (T7.10), a key for each step
    if (
      question.kind === 'keySequence' ||
      (question.kind === 'find' &&
        (question.confirm ||
          question.multiSelect ||
          question.prompt.type === 'path' ||
          question.prompt.type === 'scalePath' ||
          question.prompt.type === 'keyStaff'))
    ) {
      await answers.getByRole('button', { name: ptBR.sequence.ready }).click();
    }
  } else if ('step' in answer && question.kind === 'place') {
    // T7 (P4): the sign first, chosen apart, then the place
    if ('sign' in answer)
      await page
        .getByRole('button', { name: ptBR.pitch.words[answer.sign === 'none' ? 'noSign' : answer.sign], exact: true })
        .click();
    const moves = answer.step - question.start;
    const arrow = page.getByRole('button', { name: moves > 0 ? ptBR.staff.write.up : ptBR.staff.write.down });
    for (let i = 0; i < Math.abs(moves); i++) await arrow.click();
    await page.getByRole('button', { name: ptBR.staff.write.ready }).click();
  } else if ('pairs' in answer) {
    const cards = answers.locator('button[data-look]');
    for (const [card, name] of answer.pairs.entries()) {
      await cards.nth(card).click();
      await cards.nth(answer.pairs.length + name).click();
    }
    await page.getByRole('button', { name: ptBR.staff.pairs.ready }).click();
  } else if ('names' in answer && question.kind === 'sequence') {
    const cards = page.getByRole('group', { name: ptBR.sequence.cards }).getByRole('button');
    // a repeated note has a card of its own each time (T4 v2.0): the next one not used yet
    const used = new Set<number>();
    // T2 v2.0 (V5): the first name is given, already in its place
    const reusable = 'reusableCards' in question && question.reusableCards;
    for (const name of 'given' in question ? answer.names.slice(1) : answer.names) {
      // a bank of names (T3 v2.0): the same card again
      const card = question.cards.findIndex((c, i) => c === name && (reusable || !used.has(i)));
      used.add(card);
      await cards.nth(card).click();
    }
    await page.getByRole('button', { name: ptBR.sequence.ready }).click();
  }
}
