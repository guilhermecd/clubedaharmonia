import { useId } from 'react';
import type { StageId } from '@clube/games';
import { Art, type Inks, type Piece } from './stickers/art';
import { STAGE_STICKERS, type Shape, TRAIL_SYMBOLS, shapeOf } from './stickers/catalog';

/**
 * What a sticker marks (Fase 9.2), and so its finish: bronze for a part, silver for a stage, gold
 * for a whole trail, diamond for the whole program. The finish tells how big the goal was, never
 * how well the student did. Only `part` and `stage` are earned today; `trail` and `program` are
 * reference designs.
 */
export type StampTier = 'part' | 'stage' | 'trail' | 'program';

const METAL = { part: 'bronze', stage: 'prata', trail: 'ouro', program: 'diamante' } as const;

/**
 * A sticker of "Meu álbum musical" (the code calls it a stamp, as the API does). One component for
 * every sticker: the frame comes from the tier, the silhouette, colors and drawing from the stage's
 * entry in the sticker catalog. `code` is the part ("T2.3"), the stage ("T2") or, for the reference
 * designs, the trail ("F1"). `label` is what a screen reader says; the drawing is decorative.
 *
 * The code on the sticker stays at 16px or more from 96px wide.
 */
export function Stamp({
  tier = 'part',
  code,
  size,
  label,
  className = '',
}: {
  tier?: StampTier;
  code: string;
  size: number;
  label: string;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const stage = code.split('.')[0]!;
  const number = Number(stage.slice(1)) || 1;
  const metal = METAL[tier];
  const inks: Inks = {
    ink:
      tier === 'trail' || tier === 'program'
        ? `var(--cor-figurinha-${metal}-escuro)`
        : `var(--cor-figurinha-t${number}-tinta)`,
    paper: `var(--cor-figurinha-t${number}-papel)`,
    accent: 'var(--cor-destaque)',
  };
  const stickers = STAGE_STICKERS[stage as StageId];
  const part = Number(code.split('.')[1]);
  const drawing: readonly Piece[] | undefined =
    tier === 'part'
      ? (stickers?.parts[part] ?? stickers?.symbol)
      : tier === 'stage'
        ? stickers?.symbol
        : TRAIL_SYMBOLS[tier === 'program' ? 'program' : 'F1'];
  const height = tier === 'stage' ? 140 : 120;
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={(size * height) / 120}
      viewBox={`0 0 120 ${height}`}
      className={`shrink-0 ${className}`}
      data-tier={tier}
    >
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`var(--cor-figurinha-${metal}-claro)`} />
          <stop offset="0.5" stopColor={`var(--cor-figurinha-${metal})`} />
          <stop offset="0.72" stopColor={`var(--cor-figurinha-${metal}-claro)`} />
          <stop offset="1" stopColor={`var(--cor-figurinha-${metal})`} />
        </linearGradient>
      </defs>
      {tier === 'part' && <PartFrame shape={shapeOf(stage)} metal={metal} inks={inks} />}
      {tier === 'stage' && <StageFrame gradient={`url(#${id}m)`} inks={inks} />}
      {tier === 'trail' && <TrailFrame gradient={`url(#${id}m)`} />}
      {tier === 'program' && <ProgramFrame gradient={`url(#${id}m)`} />}
      {drawing ? (
        <g aria-hidden="true" transform={SCENE[tier]}>
          <Art pieces={drawing} inks={inks} />
        </g>
      ) : (
        <text x="60" y="64" textAnchor="middle" fontSize={28} fontWeight={800} fill={inks.ink}>
          {code}
        </text>
      )}
      {tier !== 'program' && (
        <Plate code={tier === 'trail' ? code.replace('F', 'Fase ') : code} tier={tier} metal={metal} />
      )}
    </svg>
  );
}

/**
 * The empty place of a sticker in the album: the outline of its silhouette, dashed, with the part's
 * number (or the medal's outline for a stage). Discreet: a place waiting, never a mistake.
 */
export function StampSlot({
  tier = 'part',
  code,
  size,
  label,
}: {
  tier?: 'part' | 'stage';
  code: string;
  size: number;
  label: string;
}) {
  const height = tier === 'stage' ? 140 : 120;
  const line = { fill: 'none', stroke: 'var(--cor-vazio-borda)', strokeWidth: 2, strokeDasharray: '5 5' };
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={(size * height) / 120}
      viewBox={`0 0 120 ${height}`}
      className="shrink-0"
      data-slot={tier}
    >
      {tier === 'part' ? (
        <path d={SHAPE_PATHS[shapeOf(code.split('.')[0]!)]} {...line} strokeLinejoin="round" />
      ) : (
        <>
          <path
            d="M40 92L28 136L44 128L54 138L62 104ZM80 92L92 136L76 128L66 138L58 104Z"
            {...line}
            strokeLinejoin="round"
          />
          <circle cx="60" cy="59" r="53" {...line} />
        </>
      )}
      <text
        x="60"
        y={tier === 'part' ? 68 : 69}
        textAnchor="middle"
        fontSize={28}
        fontWeight={800}
        fill="var(--cor-texto-secundario)"
      >
        {tier === 'part' ? code.split('.')[1] : code}
      </text>
    </svg>
  );
}

/** Where the 100×100 drawing goes in each frame. */
const SCENE: Record<StampTier, string> = {
  part: 'translate(21 15) scale(0.78)',
  stage: 'translate(29 28) scale(0.62)',
  trail: 'translate(32 28) scale(0.56)',
  program: 'translate(40 40) scale(0.4)',
};

/** The code on a metal plate: under the drawing of a part, over the ribbons of a stage. */
function Plate({ code, tier, metal }: { code: string; tier: StampTier; metal: string }) {
  const y = { part: 92, stage: 104, trail: 92, program: 0 }[tier];
  const width = Math.max(44, code.length * 13 + 14);
  return (
    <g>
      <rect
        x={60 - width / 2}
        y={y}
        width={width}
        height={22}
        rx={11}
        fill={`var(--cor-figurinha-${metal}-escuro)`}
        stroke={`var(--cor-figurinha-${metal}-claro)`}
        strokeWidth={1.5}
      />
      <text
        x="60"
        y={y + 17}
        textAnchor="middle"
        fontSize={20}
        fontWeight={800}
        fill={`var(--cor-figurinha-${metal}-claro)`}
      >
        {code}
      </text>
    </g>
  );
}

/** Bronze: the stage's silhouette in its paper, a metal rim, a dashed inner line and two sparkles. */
function PartFrame({ shape, metal, inks }: { shape: Shape; metal: string; inks: Inks }) {
  const d = SHAPE_PATHS[shape];
  return (
    <g>
      <path
        d={d}
        fill={inks.paper}
        stroke={`var(--cor-figurinha-${metal}-escuro)`}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <path d={d} fill="none" stroke={`var(--cor-figurinha-${metal})`} strokeWidth={2} strokeLinejoin="round" />
      <path
        d={d}
        transform="translate(60 58) scale(0.8) translate(-60 -58)"
        fill="none"
        stroke={inks.ink}
        strokeOpacity={0.35}
        strokeWidth={1.6}
        strokeDasharray="2 4"
      />
      <path d={sparkle(20, 22, 6)} fill={`var(--cor-figurinha-${metal})`} />
      <path d={sparkle(101, 80, 5)} fill={`var(--cor-figurinha-${metal})`} />
    </g>
  );
}

/** Silver: a round medal with a double rim, the stage's paper inside, and two ribbons in its ink. */
function StageFrame({ gradient, inks }: { gradient: string; inks: Inks }) {
  return (
    <g>
      <path d="M40 92L28 136L44 128L54 138L62 104Z" fill={inks.ink} />
      <path d="M80 92L92 136L76 128L66 138L58 104Z" fill={inks.ink} />
      <path
        d="M40 92L28 136L44 128L54 138L62 104ZM80 92L92 136L76 128L66 138L58 104Z"
        fill="none"
        stroke="var(--cor-figurinha-prata-escuro)"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <circle cx="60" cy="59" r="53" fill={gradient} stroke="var(--cor-figurinha-prata-escuro)" strokeWidth={2.5} />
      <circle cx="60" cy="59" r="44" fill="none" stroke="var(--cor-figurinha-prata-escuro)" strokeWidth={1.5} />
      <circle cx="60" cy="59" r="39" fill={inks.paper} stroke="var(--cor-figurinha-prata)" strokeWidth={1.5} />
    </g>
  );
}

/** The points of a rosette: `n` points between two radii around (60, 60). */
function rosette(n: number, outer: number, inner: number): string {
  const points = Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / n - Math.PI / 2;
    return `${(60 + r * Math.cos(a)).toFixed(2)} ${(60 + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
}

/** Gold: a rosette with an ornamental edge, a round center and little stars. */
function TrailFrame({ gradient }: { gradient: string }) {
  return (
    <g>
      <path
        d={rosette(20, 58, 48)}
        fill={gradient}
        stroke="var(--cor-figurinha-ouro-escuro)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle
        cx="60"
        cy="60"
        r="42"
        fill="none"
        stroke="var(--cor-figurinha-ouro-escuro)"
        strokeWidth={1.2}
        strokeDasharray="1.5 3"
      />
      <circle
        cx="60"
        cy="58"
        r="36"
        fill="var(--cor-figurinha-ouro-claro)"
        stroke="var(--cor-figurinha-ouro-escuro)"
        strokeWidth={2}
      />
      <path d={star(36, 32, 6)} fill="var(--cor-figurinha-ouro-escuro)" />
      <path d={star(84, 32, 6)} fill="var(--cor-figurinha-ouro-escuro)" />
    </g>
  );
}

/** Diamond: a cut gem, crown and pavilion facets, the symbol on a crystal disc. */
function ProgramFrame({ gradient }: { gradient: string }) {
  const edge = 'var(--cor-figurinha-diamante-escuro)';
  return (
    <g strokeLinejoin="round">
      <path d="M32 18H88L112 44L60 114L8 44Z" fill={gradient} stroke={edge} strokeWidth={2.5} />
      <path
        d="M8 44H112M32 18L44 44L60 18L76 44L88 18M44 44L60 114M76 44L60 114M8 44L60 114M112 44L60 114"
        fill="none"
        stroke={edge}
        strokeWidth={1.2}
        strokeOpacity={0.55}
      />
      <circle cx="60" cy="60" r="22" fill="var(--cor-figurinha-diamante-claro)" stroke={edge} strokeWidth={1.8} />
      <path d={sparkle(98, 18, 6)} fill={edge} />
    </g>
  );
}

const sparkle = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r}Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy}Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r}Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy}Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z`;

/** A five-pointed star. */
function star(cx: number, cy: number, r: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    return `${(cx + radius * Math.cos(a)).toFixed(2)} ${(cy + radius * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
}

/** A closed curve around (60, 58) whose radius follows `radius(angle)`. */
function around(radius: (a: number) => number, steps = 96): string {
  const points = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const r = radius(a);
    return `${(60 + r * Math.cos(a)).toFixed(2)} ${(58 + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
}

/** A regular polygon around (60, 58). */
function polygon(n: number, r: number, turn = 0): string {
  const points = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + turn;
    return `${(60 + r * Math.cos(a)).toFixed(2)} ${(58 + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
}

/** The silhouettes of the part stickers, in the 120×120 box (the plate covers the bottom). */
const SHAPE_PATHS: Record<Shape, string> = {
  scallop: around((a) => 50 + 3.5 * Math.cos(a * 14)),
  flower: around((a) => 47 + 6.5 * Math.cos(a * 8)),
  circle: around(() => 52),
  hexagon: polygon(6, 54, Math.PI / 6),
  octagon: polygon(8, 54, Math.PI / 8),
  rounded: 'M26 8H94A18 18 0 0 1 112 26V90A18 18 0 0 1 94 108H26A18 18 0 0 1 8 90V26A18 18 0 0 1 26 8Z',
  // a ticket: a rounded card with a notch on each side
  ticket:
    'M22 10H98A12 12 0 0 1 110 22V48A10 10 0 0 0 110 68V94A12 12 0 0 1 98 106H22A12 12 0 0 1 10 94V68A10 10 0 0 0 10 48V22A12 12 0 0 1 22 10Z',
  shield: 'M60 6C76 14 92 16 108 14V54C108 82 88 100 60 112C32 100 12 82 12 54V14C28 16 44 14 60 6Z',
};
