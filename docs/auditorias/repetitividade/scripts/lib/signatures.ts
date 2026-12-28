/**
 * Assinaturas diagnósticas das questões (auditoria de repetitividade, 28/12/2026).
 * Ferramenta temporária, fora do produto: lê as questões que os geradores reais produzem e as
 * compara em três níveis de normalização.
 *
 *   K1 (R1, exata): a questão inteira, sem metadados sem sentido para o aluno (index, soundRequired,
 *       mustHear, confirm, evenTiming, reviewOf). A ordem das alternativas e cartões conta.
 *   K2 (R2, embaralhamento): K1 com os índices resolvidos em valores (correctIndex, correctSet,
 *       answer, matches, rótulos "Som 1"/"nota 1") e as coleções de escolha ordenadas
 *       (options, bank, cards, arrows, names, partners, pares). Mesma questão, outra arrumação.
 *   K3 (R3, semântica): K2 sem distratores (só a resposta certa e o estímulo) e sem campos de
 *       apresentação: janela do teclado (first, whiteKeys, minimap), posição inicial da nota móvel
 *       (start, minStep, maxStep) e oitava dos cartões de nome que a tela não mostra (scaleSequence
 *       sem pauta). Mesmo estímulo, mesma operação, mesma resposta.
 *   OP (R4, operação): tipo + pergunta (kind:ask / kind:prompt.type / listen:prompt), a mesma
 *       noção do `questionType` do código, sem o sufixo de forma do listen.
 *   CT (R5, conteúdo): a escala (tônica) ou armadura de que a questão trata; senão a nota
 *       perguntada (`noteAsked`); senão a resposta certa resumida.
 */
import { createHash } from 'node:crypto';
import { noteAsked } from '../../../../../packages/games/src/keyboard/rounds';

type J = any;

const META = new Set(['index', 'soundRequired', 'mustHear', 'confirm', 'evenTiming', 'reviewOf']);

/** JSON estável: chaves em ordem. */
export function canon(x: J): string {
  if (x === null || typeof x !== 'object') return JSON.stringify(x);
  if (Array.isArray(x)) return `[${x.map(canon).join(',')}]`;
  return `{${Object.keys(x)
    .filter((k) => x[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canon(x[k])}`)
    .join(',')}}`;
}

const sorted = (xs: readonly J[]) => [...xs].map(canon).sort();
export const hash = (s: string) => createHash('sha1').update(s).digest('base64url').slice(0, 12);

function strip(q: J): J {
  const o: J = {};
  for (const k of Object.keys(q)) if (!META.has(k)) o[k] = structuredClone(q[k]);
  return o;
}

const SOUND_LABEL = /^sound(\d)$/;
const NOTE_LABEL = /^note(\d)$/;

/** K1: exata. */
export const k1 = (q: J) => canon(strip(q));

/** K2: índices resolvidos, coleções ordenadas. */
export function k2obj(q: J): J {
  const o = strip(q);
  // rótulos de posição nas alternativas: "Som 1" (listen) e "nota 1" (staffText)
  if (Array.isArray(o.options)) {
    const labels = o.options.map((x: J) => (typeof x === 'string' ? x : x?.kind === 'text' ? x.value : undefined));
    if (o.kind === 'listen' && Array.isArray(o.sounds) && labels.every((v: J) => typeof v === 'string' && SOUND_LABEL.test(v))) {
      const offset = o.sounds.length === o.options.length + 1 ? 1 : 0;
      o.options = labels.map((v: string) => ({ sound: o.sounds[offset + Number(SOUND_LABEL.exec(v)![1]) - 1] }));
      o.sounds = offset ? [o.sounds[0]] : [];
      o.compared = true;
    } else if (Array.isArray(o.notes) && labels.every((v: J) => typeof v === 'string' && NOTE_LABEL.test(v))) {
      o.options = labels.map((v: string) => ({ note: o.notes[Number(NOTE_LABEL.exec(v)![1]) - 1] }));
      o.notes = sorted(o.notes);
      o.compared = true;
    }
  }
  if (Array.isArray(o.options) && typeof o.correctIndex === 'number') {
    o.right = Array.isArray(o.correctSet) ? sorted(o.correctSet.map((i: number) => o.options[i])) : o.options[o.correctIndex];
    o.options = sorted(o.options);
    delete o.correctIndex;
    delete o.correctSet;
  }
  switch (o.kind) {
    case 'soundSequence': {
      if (o.ask === 'path') {
        o.answer = o.answer.map((i: number) => o.arrows[i]);
        o.arrows = sorted(o.arrows);
      } else {
        o.answer = o.answer.map((i: number) => o.sounds[i]);
        o.sounds = sorted(o.sounds);
      }
      break;
    }
    case 'sequence':
      o.cards = sorted(o.cards);
      break;
    case 'pathSequence':
    case 'rhythmSequence':
      o.answer = o.answer.map((i: number) => o.cards[i]);
      o.cards = sorted(o.cards);
      break;
    case 'scaleSequence':
      o.answer = o.answer.map((i: number) => o.bank[i]);
      o.bank = sorted(o.bank);
      break;
    case 'fill':
      o.bank = sorted(o.bank);
      break;
    case 'pairs':
    case 'rhythmPairs':
    case 'notePairs':
    case 'keyPairs': {
      const left = o.kind === 'pairs' || o.kind === 'rhythmPairs' ? o.cards : o.degrees ?? o.left;
      const right = o.kind === 'pairs' ? (o.names?.length ? o.names : o.partners) : o.kind === 'rhythmPairs' ? o.partners : o.right;
      o.pairs = sorted(left.map((l: J, i: number) => [l, right[o.matches[i]]]));
      for (const k of ['cards', 'names', 'partners', 'left', 'right', 'degrees', 'matches']) delete o[k];
      break;
    }
    case 'find':
      if (o.multiSelect) o.targets = [...o.targets].sort((a: number, b: number) => a - b);
      break;
  }
  return o;
}
export const k2 = (q: J) => canon(k2obj(q));

const dropOctaves = (x: J): J => {
  if (Array.isArray(x)) return x.map(dropOctaves);
  if (x && typeof x === 'object') {
    const o: J = {};
    for (const k of Object.keys(x)) if (k !== 'octave') o[k] = dropOctaves(x[k]);
    return o;
  }
  return x;
};

/**
 * Campos que são o estímulo da questão, além das alternativas. Sem nenhum deles (EM01: três escalas
 * para escolher a ordenada; Ache o erro; frases da T1; sons rotulados "Som 1"), as alternativas
 * são o próprio estímulo e ficam na K3, sem ordem.
 */
const STIMULUS = ['visual', 'notes', 'note', 'stimulus', 'keyboard', 'staff', 'keyStaff', 'score', 'written', 'prompt', 'gapNames', 'heard'];
const hasStimulus = (o: J) => STIMULUS.some((k) => o[k] !== undefined) || (Array.isArray(o.sounds) && o.sounds.length > 0);

/**
 * K3: sem distratores (quando há estímulo próprio) e sem apresentação.
 * Revisão de 28/12/2026: (a) as alternativas que são sons ou notas comparados ("Som 1", "nota 1")
 * ficam, porque o distrator é parte da discriminação (EM47/48, referência da T1/T9); (b) a janela
 * do teclado fica (na T2 a região visível é parte do problema); `withoutWindow` a retira, só para
 * medir a sensibilidade.
 */
export function k3obj(q: J, withoutWindow = false): J {
  const o = k2obj(q);
  if ('right' in o && hasStimulus(o) && !o.compared) delete o.options;
  if (o.keyboard && withoutWindow) {
    const { first, whiteKeys, minimap, ...rest } = o.keyboard;
    o.keyboard = rest;
  }
  if (o.kind === 'place') {
    delete o.start;
    delete o.minStep;
    delete o.maxStep;
  }
  if (o.kind === 'scaleSequence') {
    // EM61 (melodia): várias respostas certas; o que define a questão são casas e banco
    if (o.ask === 'melody') delete o.answer;
    else delete o.bank;
    if (!o.staff && !o.keyStaff && !o.score) {
      o.slots = dropOctaves(o.slots);
      if (o.answer) o.answer = dropOctaves(o.answer);
    }
  }
  if (o.kind === 'sequence' || o.kind === 'pathSequence' || o.kind === 'rhythmSequence') delete o.cards;
  if (o.kind === 'soundSequence') {
    if (o.ask === 'path') delete o.arrows;
    else delete o.sounds;
  }
  return o;
}
export const k3 = (q: J) => canon(k3obj(q));
/** K3 sem a janela do teclado (assinatura da 1ª versão da auditoria nesse ponto). */
export const k3w = (q: J) => canon(k3obj(q, true));

/** OP: a operação pedida. */
export function op(q: J): string {
  const sub = q.ask ?? (q.prompt && typeof q.prompt === 'object' ? q.prompt.type : q.prompt);
  return `${q.kind}${sub ? `:${sub}` : ''}${q.spot ? ':spot' : ''}`;
}

const SIGN: Record<string, string> = { none: '', sharp: '♯', flat: '♭', natural: '♮' };
const ACC = (a: number) => (a === 1 ? '♯' : a === -1 ? '♭' : a === 2 ? '𝄪' : a === -2 ? '𝄫' : '');
const nameStr = (n: J) => (n && 'sign' in n ? `${n.letter}${SIGN[n.sign] ?? n.sign}` : `${n.letter}${ACC(n.accidental)}`);

/** Primeiro objeto `signs` (armadura) achado na questão. */
function findSigns(x: J, depth = 0): J[] | undefined {
  if (!x || typeof x !== 'object' || depth > 6) return undefined;
  if (Array.isArray(x.signs) && x.signs.every((s: J) => s && typeof s === 'object' && 'step' in s && 'sign' in s)) return x.signs;
  for (const v of Object.values(x)) {
    const found = findSigns(v, depth + 1);
    if (found) return found;
  }
  return undefined;
}

/** CT: o conteúdo musical tratado. */
export function content(q: J): string {
  const scale = q.scale ?? q.prompt?.scale;
  if (scale && typeof scale === 'object' && 'letter' in scale) return `escala ${nameStr(scale)}`;
  if (q.kind === 'keySignature' && q.source) return `armadura ${findSigns(q.source)?.length ?? 0}`;
  const signs = q.kind?.startsWith('key') || q.kind === 'pitch' || q.kind === 'find' || q.kind === 'place' || q.kind === 'scaleSequence' ? findSigns(q) : undefined;
  if (signs) return `armadura ${signs.length}${signs[0] ? (signs[0].sign === 'sharp' ? '♯' : '♭') : ''}`;
  try {
    const n = noteAsked(q);
    if (n) return `nota ${n}`;
  } catch {
    /* tipos sem nota */
  }
  const o = k3obj(q);
  return `resposta ${hash(canon(o.right ?? o.answer ?? o.pairs ?? o.targets ?? o))}`;
}

/** Texto curto e legível de uma estrutura (notas como "Dó4"). */
export function compact(x: J): string {
  const s = (v: J): string => {
    if (v === null) return '_';
    // coleções ordenadas guardam cada item como JSON estável
    if (typeof v === 'string' && /^[[{]/.test(v)) {
      try {
        return s(JSON.parse(v));
      } catch {
        return v;
      }
    }
    if (typeof v !== 'object') return String(v);
    if (Array.isArray(v)) return `[${v.map(s).join(' ')}]`;
    if (v.note && typeof v.note === 'object' && 'letter' in v.note && 'octave' in v) return `${nameStr(v.note)}${v.octave}`;
    if ('letter' in v && 'accidental' in v && Object.keys(v).length <= 3) return `${nameStr(v)}${v.octave ?? ''}`;
    if ('letter' in v && 'sign' in v && Object.keys(v).length <= 3) return `${nameStr(v)}${v.octave ?? ''}`;
    if (v.kind === 'name' && v.note) return s(v.note);
    if (v.kind === 'step') return v.value === 2 ? 'T' : 'ST';
    if (Array.isArray(v.events)) return `♪(${v.events.map((e: J) => e.pitch ?? e.synth ?? '').filter(Boolean).slice(0, 8).join(',')})`;
    return `{${Object.entries(v)
      .filter(([k]) => !['kind', 'index', 'claim'].includes(k) || k === 'kind')
      .map(([k, w]) => (k === 'kind' ? String(w) : `${k}:${s(w)}`))
      .join(' ')}}`;
  };
  return s(x);
}
