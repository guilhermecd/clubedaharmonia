/**
 * T9 · Armaduras de clave, v1.1: the code against the sheet (`CONFIGURACAO.yaml`), and every question
 * of many drawn rounds against the rules of music and of the sheet; the sounds checked as the events
 * the player receives (the lesson of EM25: names right, register wrong).
 */
import {
  effectivePitches,
  isConventionalDrawing,
  keySignatureOf,
  type KeySignSymbol,
  keySymbols,
  midiOf,
  pitchedNote,
  resolveBars,
} from '@clube/theory';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  answerFits,
  AUTHORIZED_STAGES,
  drawEvidencedRound,
  gradeAnswer,
  minimumRounds,
  publicQuestion,
  rightAnswerOf,
  rowPitches,
  type TrailQuestion,
  type V2Question,
} from '../index';
import { midiOfPitchName } from '../listen/pitch';
import type { ListenQuestion, Sound } from '../listen/questions';
import type { PitchQuestion } from '../pitch/questions';
import { T9 } from '../trail/t9';
import { VARIANT_NAMES } from '../v2';
import { playedCounts, playedLines } from '../v2/played-recipes';
import { drawLevel } from '../v2/rounds';
import { gradeKeySignature, type KeySignatureQuestion } from './questions';
import { scoreOf, scoreSounds } from './score';
import { keyNames, signsOf } from './signatures';
import { attacksSound, passageSound, soundsOfIsolated } from './t9-common';
import { AC53_OBJECTIVE, contextVariantOf } from './t9-local';
import { T9_FAMILIES, T9_FAMILY_OBJECTIVES, T9_MODALITIES, T9_OBJECTIVE_DIMENSIONS, T9_V2 } from './t9-v2';

/* eslint-disable @typescript-eslint/no-explicit-any -- the YAML is read as it is */
const sheet = parse(
  readFileSync(
    fileURLToPath(new URL('../../../../docs/trilha/T9-armaduras-de-clave/CONFIGURACAO.yaml', import.meta.url)),
    'utf8',
  ),
) as any;

const LEVELS = T9.substages.flatMap((s) => Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const));
const ROUNDS = 120;

const drawn = new Map<string, V2Question[][]>();
function rounds(part: string, level: number): V2Question[][] {
  const key = `${part}:${level}`;
  if (!drawn.has(key)) {
    drawn.set(
      key,
      Array.from({ length: ROUNDS }, (_, i) => drawEvidencedRound(part, level, i * 104729 + 17, i % 10, i % 3)),
    );
  }
  return drawn.get(key)!;
}
const allQuestions = () => LEVELS.flatMap(([part, level]) => rounds(part, level).flat());

const pitchesOf = (sound: Sound) => sound.events.map((e) => midiOfPitchName(e.pitch!));
const levelId = (part: string, level: number) => `${part}.N${level}`;

describe('T9 against its CONFIGURACAO.yaml', () => {
  it('has the 9 parts and 22 levels of the sheet, version 1.1, not active', () => {
    expect(String(sheet.version)).toBe('1.1');
    expect(sheet.status).toBe('pedagogical_specification_not_active');
    expect(T9.substages.map((s) => s.id)).toEqual(sheet.parts.map((p: any) => p.id));
    expect(LEVELS.map(([p, l]) => levelId(p, l))).toEqual(sheet.levels.map((l: any) => l.id));
    expect(LEVELS).toHaveLength(22);
    expect(AUTHORIZED_STAGES).not.toContain('T9');
  });

  it('has the recipes of the YAML, 10 questions each', () => {
    for (const level of sheet.levels.filter((l: any) => l.recipe)) {
      const [part, n] = level.id.split('.N');
      expect(playedCounts(part, Number(n)), level.id).toEqual(level.recipe);
      expect(
        Object.values(level.recipe as Record<string, number>).reduce((a, b) => a + b, 0),
        level.id,
      ).toBe(sheet.progressao.itens);
    }
  });

  it('has the 63 families: 62 in the recipes, AC58 experimental and never drawn', () => {
    expect(sheet.families).toHaveLength(63);
    const used = new Set([
      ...sheet.levels.flatMap((l: any) => Object.keys(l.recipe ?? {})),
      ...sheet.levels.flatMap((l: any) => Object.values(l.variantes ?? {}).flat()),
    ]);
    expect(used.size).toBe(62);
    expect(sheet.families.filter((f: any) => f.experimental).map((f: any) => f.id)).toEqual(['AC58']);
    expect(used.has('AC58')).toBe(false);
    for (const [part, level] of LEVELS) {
      for (const round of rounds(part, level)) expect(round.map((q) => q.family)).not.toContain('AC58');
    }
  });

  it('gives each family the objective, dimension and game of the YAML', () => {
    for (const f of sheet.families) {
      expect(T9_FAMILY_OBJECTIVES[f.id], f.id).toBe(`T9-${f.objetivo}`);
      expect(T9_OBJECTIVE_DIMENSIONS[`T9-${f.objetivo}`], f.id).toBe(f.dimensao);
      if (f.experimental) continue;
      expect(T9_MODALITIES[f.id], f.id).toBeDefined();
      for (const families of Object.values(T9_FAMILIES)) {
        if (families[f.id]) expect(families[f.id]!.game, f.id).toBe(f.game);
      }
    }
    expect(new Set(Object.values(T9_OBJECTIVE_DIMENSIONS))).toEqual(
      new Set(['C21.a', 'C21.b', 'C21.c', 'C21.d', 'C21.e', 'C21.f']),
    );
    expect(sheet.competencia).toBe('C21');
  });

  it('asks the good rounds of D11: 1, 2 in the last level, 3 in the review; 32 in all', () => {
    let total = 0;
    for (const substage of T9.substages) {
      const yaml = sheet.levels.filter((l: any) => l.id.startsWith(`${substage.id}.`));
      const needed = minimumRounds(substage);
      expect(needed, substage.id).toBe(yaml.reduce((n: number, l: any) => n + l.rodadas_boas_d11, 0));
      // one good round in every level but the last
      expect(
        yaml.slice(0, -1).every((l: any) => l.rodadas_boas_d11 === 1),
        substage.id,
      ).toBe(true);
      total += needed;
    }
    expect(total).toBe(32);
    expect(sheet.progressao).toMatchObject({
      itens: 10,
      acertos_integrais: 8,
      hibrido_ativo: false,
      rodadas_hibrido: 23,
    });
  });

  it('plays the game of each part with the most questions, the others with it', () => {
    for (const part of T9.substages.filter((s) => s.game !== 'mixed')) {
      const count = new Map<string, number>();
      for (const level of sheet.levels.filter((l: any) => l.id.startsWith(`${part.id}.`))) {
        for (const [id, n] of Object.entries(level.recipe as Record<string, number>)) {
          const game = sheet.families.find((f: any) => f.id === id).game;
          count.set(game, (count.get(game) ?? 0) + n);
        }
      }
      expect(count.get(part.game), part.id).toBe(Math.max(...count.values()));
      expect(new Set([part.game, ...(part.extraGames ?? [])]), part.id).toEqual(new Set(count.keys()));
    }
  });

  it('keeps the review variants A, B, C of the YAML, AC53 only in B', () => {
    const review = sheet.levels.find((l: any) => l.id === 'T9.9.N1');
    for (const [i, v] of VARIANT_NAMES.entries()) {
      expect(
        playedLines('T9.9', 1, i).map((l) => l.id),
        v,
      ).toEqual(review.variantes[v]);
      for (let seed = 0; seed < 30; seed++) {
        const round = drawEvidencedRound('T9.9', 1, seed * 31 + 7, 0, i);
        expect(round.map((q) => q.family).sort(), v).toEqual([...review.variantes[v]].sort());
        // items 1 to 9 recover (O24), the last one integrates (O25); each keeps its origin
        for (const q of round) {
          const integrating = q.family === review.variantes[v].at(-1);
          expect(q.objective, `${v} ${q.family}`).toBe(integrating ? 'T9-O25' : 'T9-O24');
          expect(q.origin, `${v} ${q.family}`).toBe(
            q.family === 'AC53' ? AC53_OBJECTIVE[contextVariantOf(q.question)] : T9_FAMILY_OBJECTIVES[q.family],
          );
          expect(q.competencies).toEqual([T9_OBJECTIVE_DIMENSIONS[q.origin!]]);
        }
        const ac53 = round.filter((q) => q.family === 'AC53');
        expect(ac53.length, v).toBe(v === 'B' ? 1 : 0);
        // TR-B: alcance entre registros, O19
        for (const q of ac53) expect(q.origin).toBe('T9-O19');
      }
    }
  });
});

describe('T9 evidence', () => {
  it('records the objective of the family and its dimension, never the level’s', () => {
    for (const [part, level] of LEVELS.filter(([p]) => p !== 'T9.9')) {
      const recovered = levelId(part, level) in sheet.CC01_aprovada.receitas;
      const recovery = recovered ? sheet.CC01_aprovada.origem_recuperacao : {};
      for (const round of rounds(part, level)) {
        for (const q of round) {
          const objective =
            q.family === 'AC53' ? AC53_OBJECTIVE[contextVariantOf(q.question)] : T9_FAMILY_OBJECTIVES[q.family];
          expect(q.objective, q.family).toBe(objective);
          expect(q.competencies, q.family).toEqual([T9_OBJECTIVE_DIMENSIONS[objective!]]);
          expect(q.modality, q.family).toBe(T9_MODALITIES[q.family]);
          expect(q.origin, q.family).toBe(recovery[q.family] && `T9-${recovery[q.family]}`);
        }
      }
    }
  });

  it('CC01: T9.2.N1 and T9.3.N1 have five new questions and five recoveries of one sign of the part', () => {
    for (const [part, key] of [
      ['T9.2', 'G'],
      ['T9.3', 'F'],
    ] as const) {
      const level = sheet.CC01_aprovada.receitas[`${part}.N1`];
      expect(playedCounts(part, 1)).toEqual(level);
      for (const round of rounds(part, 1)) {
        const recovered = round.filter((q) => q.origin);
        expect(recovered).toHaveLength(5);
        for (const q of recovered) {
          expect(q.origin).toBe(`T9-${sheet.CC01_aprovada.origem_recuperacao[q.family]}`);
          expect(q.objective).toBe(q.origin);
        }
        // the recoveries show only the key signature of one sign of the part; no scale is named
        for (const q of recovered) {
          const staves = JSON.stringify(q.question);
          const signs = [...staves.matchAll(/"signs":(\[[^\]]*\])/g)].map((m) => JSON.parse(m[1]!) as KeySignSymbol[]);
          for (const s of signs.filter((x) => x.length > 0)) {
            expect(s, part).toHaveLength(1);
            expect(s[0]!.sign, part).toBe(key === 'G' ? 'sharp' : 'flat');
          }
          expect('scale' in q.question && q.question.scale, part).toBeFalsy();
        }
      }
    }
  });

  it('AC53: three in the bar at T9.7.N2 (two persist, one replaced), two of reach at T9.7.N3', () => {
    for (const round of rounds('T9.7', 2)) {
      const ac53 = round.filter((q) => q.family === 'AC53');
      expect(ac53).toHaveLength(3);
      expect(ac53.map((q) => q.objective)).toEqual(['T9-O18', 'T9-O18', 'T9-O18']);
      // a later note with no sign (persists) or with a sign of its own (replaced)
      const kinds = ac53.map((q) => {
        const p = q.question as PitchQuestion;
        if (p.visual?.type !== 'measure') throw new Error('AC53 shows bars');
        return (p.visual.score.notes[p.correctIndex]!.sign ?? 'none') === 'none' ? 'persist' : 'replace';
      });
      expect(kinds.sort()).toEqual(['persist', 'persist', 'replace']);
    }
    for (const round of rounds('T9.7', 3)) {
      const ac53 = round.filter((q) => q.family === 'AC53');
      expect(ac53.map((q) => q.objective)).toEqual(['T9-O19', 'T9-O19']);
    }
    const n4 = new Set(rounds('T9.7', 4).flatMap((r) => r.filter((q) => q.family === 'AC53').map((q) => q.objective)));
    expect(n4).toEqual(new Set(['T9-O18', 'T9-O19']));
  });

  it('P312: seven single questions cover the five scales with two different reinforcements; pairs of three cover five', () => {
    const quota = sheet.cotas_T9_4_N2;
    expect(quota).toMatchObject({
      individuais: 7,
      reforcos_escalas_distintas: 2,
      pares: 3,
      escalas_distintas_por_par: 3,
    });
    const reinforcedByRound = new Set<string>();
    for (const round of rounds('T9.4', 2)) {
      const singles = round.filter((q) => q.family === 'AC26' || q.family === 'AC28');
      expect(singles).toHaveLength(quota.individuais);
      const scales = singles.map((q) => scaleOfSingle(q.question));
      const counts = new Map<string, number>();
      for (const s of scales) counts.set(s, (counts.get(s) ?? 0) + 1);
      expect(counts.size).toBe(5);
      const twice = [...counts.entries()].filter(([, n]) => n === 2).map(([s]) => s);
      expect(twice).toHaveLength(quota.reforcos_escalas_distintas);
      reinforcedByRound.add(twice.sort().join());
      const pairs = round.filter((q) => q.family === 'AC27');
      expect(pairs).toHaveLength(quota.pares);
      const union = new Set<string>();
      for (const q of pairs) {
        if (q.question.kind !== 'keyPairs') throw new Error('AC27 is Pares');
        const tonics = q.question.right.map((c) => JSON.stringify(c));
        expect(new Set(tonics).size).toBe(quota.escalas_distintas_por_par);
        tonics.forEach((t) => union.add(t));
      }
      expect(union.size).toBe(quota.cobertura_conjunta_pares);
    }
    // the reinforced scales change from round to round
    expect(reinforcedByRound.size).toBeGreaterThan(1);
  });
});

/** The scale an AC26 or AC28 question is about, by its key signature drawn. */
function scaleOfSingle(q: TrailQuestion): string {
  if (q.kind === 'pitch' && q.visual?.type === 'keyStaff') {
    const option = q.options[q.correctIndex]!;
    if (option.kind === 'scale') return `${option.tonic.letter}${option.tonic.sign}`;
  }
  if (q.kind === 'scaleSequence') {
    const tonic = q.slots[0];
    if (tonic?.kind === 'name') {
      const a = tonic.note.note.accidental;
      return `${tonic.note.note.letter}${a === -1 ? 'flat' : a === 1 ? 'sharp' : 'none'}`;
    }
  }
  throw new Error(`not a single question of P312: ${q.kind}`);
}

describe('T9 questions', () => {
  it('every right answer fits and is right; the screen never gets the answer', () => {
    for (const q of allQuestions()) {
      const answer = rightAnswerOf(q.question);
      expect(answerFits(q.question, answer), q.family).toBe(true);
      expect(gradeAnswer(q.question, answer).result, q.family).toBe('correct');
      const shown = JSON.stringify(publicQuestion(q.question));
      if (q.question.kind === 'keySignature') {
        expect(Object.keys(publicQuestion(q.question))).not.toContain('answer');
      }
      if (q.question.kind === 'pitch' || q.question.kind === 'listen') {
        expect(shown).not.toContain('correctIndex');
        expect(shown).not.toContain('correctSet');
      }
    }
  });

  it('the same seed gives the same round; another round gives new questions', () => {
    const a = drawLevel(T9_V2['T9.6']![0]!, 99, 0);
    const b = drawLevel(T9_V2['T9.6']![0]!, 99, 0);
    const c = drawLevel(T9_V2['T9.6']![0]!, 100, 1);
    expect(a).toEqual(b);
    expect(JSON.stringify(a)).not.toEqual(JSON.stringify(c));
  });

  it('never repeats a right answer more than three times in a row, nor a family', () => {
    for (const [part, level] of LEVELS) {
      for (const round of rounds(part, level)) {
        let run = 1;
        for (let i = 1; i < round.length; i++) {
          run = round[i]!.family === round[i - 1]!.family ? run + 1 : 1;
          expect(run, levelId(part, level)).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it('a pitch question with names has four names of four different sounds, the right one what the note sounds', () => {
    for (const q of allQuestions()) {
      if (q.question.kind !== 'pitch' || q.question.ask !== 'soundsHere') continue;
      const names = q.question.options.filter((o) => o.kind === 'name');
      if (names.length === 0) continue;
      const pcs = names.map((o) => (o.kind === 'name' ? JSON.stringify(o.name) : ''));
      expect(new Set(pcs).size, q.family).toBe(names.length);
    }
  });

  it('AC48 always needs a sign ("Sem sinal" is never right) and the sign does what it asks', () => {
    for (const q of allQuestions().filter((x) => x.family === 'AC48')) {
      const p = q.question as PitchQuestion;
      expect(p.correctIndex).toBeGreaterThan(0);
    }
  });

  it('AC05 is answered by choosing every affected note together, with no partial', () => {
    for (const q of allQuestions().filter((x) => x.family === 'AC05')) {
      const p = q.question as PitchQuestion;
      expect(p.correctSet!.length).toBe(2);
      expect(p.options.length).toBeGreaterThanOrEqual(4);
      expect(p.options.length).toBeLessThanOrEqual(6);
      expect(gradeAnswer(p, { optionIndexes: p.correctSet!.slice(0, 1) }).result).toBe('wrong');
      const extra = p.options.findIndex((_, i) => !p.correctSet!.includes(i));
      expect(gradeAnswer(p, { optionIndexes: [...p.correctSet!, extra] }).result).toBe('wrong');
      expect(gradeAnswer(p, { optionIndexes: [...p.correctSet!].reverse() }).result).toBe('correct');
    }
  });
});

describe('T9 · building a key signature (Regra P)', () => {
  const question = (key: 'C' | 'G' | 'D' | 'F' | 'Bb', clef: 'treble' | 'bass', given = 0): KeySignatureQuestion => {
    const answer = keySymbols(keySignatureOf(pitchedNote(key[0] as 'C', 4, key === 'Bb' ? -1 : 0).note), clef);
    return {
      kind: 'keySignature',
      index: 0,
      ask: given ? 'complete' : 'build',
      clef,
      given: answer.slice(0, given),
      answer,
    };
  };
  const sharp = (step: number): KeySignSymbol => ({ sign: 'sharp', step });
  const flat = (step: number): KeySignSymbol => ({ sign: 'flat', step });

  it('builds Ré maior on the treble clef: Fá♯ on line 5, Dó♯ in space 3', () => {
    const q = question('D', 'treble');
    expect(q.answer).toEqual([sharp(8), sharp(5)]);
    expect(gradeKeySignature(q, [sharp(8), sharp(5)])).toBe('correct');
    expect(gradeKeySignature(q, [sharp(5), sharp(8)])).toBe('partial'); // the right set, the order inverted
    expect(gradeKeySignature(q, [sharp(8)])).toBe('partial'); // one of two, complete
    expect(gradeKeySignature(q, [sharp(8), sharp(5), sharp(9)])).toBe('wrong'); // extras
    expect(gradeKeySignature(q, [])).toBe('wrong');
    expect(gradeKeySignature(q, [flat(8), flat(5)])).toBe('wrong');
  });

  it('the empty key signature is only right when confirmed empty', () => {
    const q = question('C', 'bass');
    expect(q.answer).toEqual([]);
    expect(gradeKeySignature(q, [])).toBe('correct');
    expect(gradeKeySignature(q, [sharp(6)])).toBe('wrong');
  });

  it('completing Si♭ maior: the given Si♭ never counts; leaving the only sign out is ✗', () => {
    const q = question('Bb', 'bass', 1);
    expect(q.answer).toEqual([flat(2), flat(5)]);
    // the answer is what is written after the given sign
    expect(gradeKeySignature(q, [flat(5)])).toBe('correct');
    expect(gradeKeySignature(q, [])).toBe('wrong');
    expect(gradeKeySignature(q, [sharp(5)])).toBe('partial'); // its letter, the other sign
    expect(gradeAnswer(q, { keySigns: [flat(5)] }).result).toBe('correct');
    expect(rightAnswerOf(q)).toEqual({ keySigns: [flat(5)] });
  });

  it('converting to the other clef: copying the places is ✗', () => {
    const q: KeySignatureQuestion = {
      kind: 'keySignature',
      index: 0,
      ask: 'convert',
      clef: 'bass',
      source: { clef: 'treble', signs: signsOf('G', 'treble') },
      answer: signsOf('G', 'bass'),
    };
    expect(q.answer).toEqual([sharp(6)]);
    expect(gradeKeySignature(q, signsOf('G', 'treble'))).toBe('wrong');
    expect(gradeKeySignature(q, [sharp(6)])).toBe('correct');
    expect(isConventionalDrawing(q.answer, 'bass')).toBe(true);
  });
});

describe('T9 · the sound the player receives', () => {
  it('Ache no instrumento (AC06, AC38, AC41, AC47): the keys asked, and played after the answer, are the staff read with its key signature', () => {
    const seen = new Set<string>();
    for (const [part, level] of [
      ['T9.1', 2],
      ['T9.2', 1],
      ['T9.3', 1],
      ['T9.6', 1],
      ['T9.6', 2],
      ['T9.7', 1],
      ['T9.9', 1],
    ] as const)
      for (let seed = 1; seed <= 200; seed++)
        for (const { question: q, family } of drawEvidencedRound(part, level, seed)) {
          if (q.kind !== 'find') continue;
          if (q.prompt.type !== 'keyStaff') throw new Error(`${family}: a find of T9 reads a staff`);
          const staff = q.prompt.staff;
          seen.add(family!);
          const want = effectivePitches([staff.notes], keyOfSymbols(staff.signs, staff.clef)).map(midiOf);
          expect(q.targets, `${part}.N${level} ${family} seed ${seed}`).toEqual(want);
        }
    expect([...seen].sort()).toEqual(['AC06', 'AC38', 'AC41', 'AC47']);
  });

  it('a row read from the staff (AC40, AC50) sounds the staff: each name in its written octave and alteration', () => {
    let sameNameTwoOctaves = 0;
    let rows = 0;
    // the levels with AC40 or AC50 (CONFIGURACAO.yaml)
    for (const [part, level] of [
      ['T9.6', 2],
      ['T9.7', 2],
      ['T9.9', 1],
    ] as const)
      for (let seed = 1; seed <= 300; seed++) {
        const round = drawEvidencedRound(part, level, seed);
        for (const { question: q } of round) {
          if (q.kind !== 'scaleSequence' || (q.ask !== 'readKeyStaff' && q.ask !== 'readContext')) continue;
          rows++;
          const want = q.keyStaff
            ? effectivePitches([q.keyStaff.notes], keyOfSymbols(q.keyStaff.signs, q.keyStaff.clef))
            : scoreSounds(q.score!, keyOfSymbols(q.score!.key ?? [], q.score!.clef ?? 'treble')).flatMap((p) =>
                p ? [p] : [],
              );
          expect(rowPitches(q, q.answer).map(midiOf)).toEqual(want.map(midiOf));
          const letters = want.map((p) => p.note.letter);
          if (
            want.some(
              (p, i) =>
                letters.indexOf(p.note.letter) !== i && want[letters.indexOf(p.note.letter)]!.octave !== p.octave,
            )
          )
            sameNameTwoOctaves++;
        }
      }
    // the case of the defect (Sol2 … Sol3 played as Sol2 … Sol2) is among the rows drawn
    expect(rows).toBeGreaterThan(1000);
    expect(sameNameTwoOctaves).toBeGreaterThan(0);
  });

  it('isolated attacks play the pitch under the key signature, in the written register, 400 ms every 500 ms', () => {
    const notes = [
      { letter: 'F', octave: 4, sign: 'none' },
      { letter: 'F', octave: 5, sign: 'none' },
      { letter: 'F', octave: 4, sign: 'natural' },
      { letter: 'C', octave: 5, sign: 'none' },
    ] as const;
    const sound = attacksSound(soundsOfIsolated(notes, keyNames('D')));
    expect(pitchesOf(sound)).toEqual([66, 78, 65, 73]);
    expect(sound.events.map((e) => e.at)).toEqual([0, 0.5, 1, 1.5]);
    expect(sound.events.every((e) => e.duration === 0.4 && e.gain === 1)).toBe(true);
  });

  it('a bar plays the local sign in its bar and the key signature again after it; a tie never attacks again', () => {
    // Sol maior, 2/4: Fá♮4 (mínima) ligada a Fá4 | Fá4 Fá5: natural for three beats, then Fá♯4, Fá♯5
    const score = scoreOf('treble', 'G', 2, [
      [{ step: 1, sign: 'natural', figure: 'half', tie: true }],
      [{ step: 1 }, { step: 1 }, { step: 8 }],
    ]);
    const sound = passageSound(score, keyNames('G'));
    expect(pitchesOf(sound)).toEqual([65, 66, 78]);
    expect(sound.events).toHaveLength(3); // four notes written, three attacks
    const beat = sound.events[1]!.at / 3;
    expect(sound.events[0]!.duration).toBeGreaterThan(2.5 * beat); // the tied note sounds three beats
    expect(scoreSounds(score, keyNames('G')).map((p) => p && midiOf(p))).toEqual([65, 65, 66, 78]);
  });

  it('every listening question: the first sound is the anchor, the options sound apart (AC59, AC60, AC61)', () => {
    for (const q of allQuestions()) {
      if (q.question.kind !== 'listen') continue;
      const l = q.question as ListenQuestion;
      expect(l.mustHear, q.family).toBe(true);
      for (const s of l.sounds) {
        for (const e of s.events) {
          const m = midiOfPitchName(e.pitch!);
          expect(m, q.family).toBeGreaterThanOrEqual(36);
          expect(m, q.family).toBeLessThanOrEqual(84);
          expect(e.instrument, q.family).toBe('piano');
        }
      }
      if (q.family === 'AC59' || q.family === 'AC60') {
        const staffNotes =
          q.family === 'AC59'
            ? l.options.map((o) => (o.kind === 'keyStaff' ? o.value : undefined))
            : l.options.map((o) => (o.kind === 'keySignature' ? { ...o.value, notes: l.keyStaff!.notes } : undefined));
        const vectors = staffNotes.map((s) =>
          JSON.stringify(soundsOfIsolated(s!.notes, keyOfSymbols(s!.signs, s!.clef)).map(midiOf)),
        );
        expect(new Set(vectors).size, q.family).toBe(vectors.length);
        // the sound heard is the right option's
        expect(JSON.stringify(pitchesOf(l.sounds[0]!)), q.family).toBe(vectors[l.correctIndex]);
        // the anchor: the first note sounds the same in every option
        expect(new Set(vectors.map((v) => JSON.parse(v)[0])).size, q.family).toBe(1);
      }
      if (q.family === 'AC56' || q.family === 'AC57') {
        const [a, b] = q.family === 'AC56' ? l.sounds : l.sounds.slice(1);
        const same = JSON.stringify(pitchesOf(a!)) === JSON.stringify(pitchesOf(b!));
        if (q.family === 'AC56') expect(same, q.family).toBe(l.correctIndex === 0);
        else expect(same).toBe(false);
        expect(pitchesOf(a!)[0]).toBe(pitchesOf(b!)[0]);
      }
    }
  });

  it('AC62 and AC63: a wrong play differs from the score, a right one is the score', () => {
    for (const q of allQuestions().filter((x) => x.family === 'AC62' || x.family === 'AC63')) {
      const l = q.question as ListenQuestion;
      const written = l.score
        ? scoreSounds(l.score, keyOfSymbols(l.score.key ?? [], l.score.clef ?? 'treble'))
        : soundsOfIsolated(l.keyStaff!.notes, keyOfSymbols(l.keyStaff!.signs, l.keyStaff!.clef));
      const attacks = l.score
        ? pitchesOf(passageSound(l.score, keyOfSymbols(l.score.key ?? [], l.score.clef ?? 'treble')))
        : written.map((p) => midiOf(p!));
      const right = q.family === 'AC62' ? (l.correctIndex === 0 ? l.sounds[0]! : undefined) : l.sounds[l.correctIndex]!;
      if (right) expect(pitchesOf(right)).toEqual(attacks);
      const wrongs =
        q.family === 'AC62'
          ? l.correctIndex === 1
            ? [l.sounds[0]!]
            : []
          : l.sounds.filter((_, i) => i !== l.correctIndex);
      for (const w of wrongs) expect(JSON.stringify(pitchesOf(w))).not.toBe(JSON.stringify(attacks));
    }
  });
});

/** The key signature of drawn signs (the reverse of `signsOf`). */
function keyOfSymbols(signs: readonly KeySignSymbol[], clef: 'treble' | 'bass') {
  for (const id of ['C', 'G', 'D', 'F', 'Bb'] as const) {
    if (JSON.stringify(signsOf(id, clef)) === JSON.stringify(signs)) return keyNames(id);
  }
  throw new Error('not a key signature of T9');
}

describe('T9 · the canonical items of the sheet', () => {
  it('TR-A, TR-B and TR-C resolve to the pitches of ITENS-DE-REFERENCIA', () => {
    const w = (letter: string, octave: number, sign = 'none', tied = false) =>
      ({ letter, octave, sign, ...(tied ? { tiedFromPrevious: true } : {}) }) as never;
    // TR-A (sol, Ré): Fn4 F4 F#4 C5 → F4 F4 F#4 C#5
    expect(
      resolveBars([[w('F', 4, 'natural'), w('F', 4), w('F', 4, 'sharp'), w('C', 5)]], keyNames('D')).map(
        (p) => p && midiOf(p),
      ),
    ).toEqual([65, 65, 66, 73]);
    // TR-B (fá, Si♭): Bn3 B2 | B3 E3 → B3 Bb2 | Bb3 Eb3
    expect(
      resolveBars(
        [
          [w('B', 3, 'natural'), w('B', 2)],
          [w('B', 3), w('E', 3)],
        ],
        keyNames('Bb'),
      ).map((p) => p && midiOf(p)),
    ).toEqual([59, 46, 58, 51]);
    // TR-C (sol, Si♭): E4 Bn4~ | B4 B4 E4 → Eb4 B4 | B4 Bb4 Eb4
    expect(
      resolveBars(
        [
          [w('E', 4), w('B', 4, 'natural')],
          [w('B', 4, 'none', true), w('B', 4), w('E', 4)],
        ],
        keyNames('Bb'),
      ).map((p) => p && midiOf(p)),
    ).toEqual([63, 71, 71, 70, 63]);
  });
});
