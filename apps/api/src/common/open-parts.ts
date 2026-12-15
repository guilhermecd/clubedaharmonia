import type { TrailUnlock } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';

/** What the trail needs to know of one part of one student. */
export interface PartRow {
  substage: string;
  level: number;
  goodRounds: number;
  completedAt: Date | null;
  unlockedBy: TrailUnlock;
  cardSeenAt: Date | null;
  createdAt: Date;
}

/** The parts the teacher has released to the whole class now, and since when. */
export async function releasedParts(prisma: PrismaService, classroomId: string): Promise<Map<string, Date>> {
  const releases = await prisma.trailRelease.findMany({
    where: { classroomsId: classroomId, deletedAt: null },
    select: { substage: true, releasedAt: true },
  });
  return new Map(releases.map((r) => [r.substage, r.releasedAt]));
}

/**
 * The student has the part whatever the class has released: reached by the trail, opened by the
 * teacher for them, or already finished. A row kept only because of a release (`classroom`)
 * holds what was played, and opens nothing by itself.
 */
export const isOwn = (row: Pick<PartRow, 'unlockedBy' | 'completedAt'>): boolean =>
  row.unlockedBy !== 'classroom' || row.completedAt !== null;

/**
 * The parts open to one student: their own rows, and the ones released to the class, with or
 * without a row yet. Every screen must read the progress through here, never the table alone.
 */
export function openParts(rows: readonly PartRow[], released: ReadonlyMap<string, Date>): PartRow[] {
  const known = new Set(rows.map((r) => r.substage));
  return [
    ...rows.flatMap((r): PartRow[] => {
      const since = released.get(r.substage);
      if (r.unlockedBy === 'classroom' && since) return [{ ...r, createdAt: since }];
      return isOwn(r) ? [r] : [];
    }),
    ...[...released]
      .filter(([substage]) => !known.has(substage))
      .map(([substage, since]): PartRow => ({
        substage,
        level: 1,
        goodRounds: 0,
        completedAt: null,
        unlockedBy: 'classroom',
        cardSeenAt: null,
        createdAt: since,
      })),
  ];
}
