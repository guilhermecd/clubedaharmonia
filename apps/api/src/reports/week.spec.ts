import { describe, expect, it } from 'vitest';
import { daysBetween, localDate, weekOf } from './week.js';

describe('weekOf (São Paulo time)', () => {
  it('runs from Monday 00:00 to the next Monday, in local time', () => {
    // Wednesday 16 December 2026, 15:00 in São Paulo
    const week = weekOf(new Date('2026-12-16T18:00:00Z'));
    expect(week.days).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(week.start.toISOString()).toBe('2026-12-14T03:00:00.000Z');
    expect(week.end.toISOString()).toBe('2026-12-21T03:00:00.000Z');
  });

  it('Sunday 23h in São Paulo is still that week, though it is already Monday in UTC', () => {
    const sundayNight = new Date('2026-12-21T02:00:00Z'); // Sunday 20th, 23:00 local
    expect(localDate(sundayNight)).toBe('2026-12-20');
    expect(weekOf(sundayNight).days[0]).toBe('2026-12-14');
    // one hour later it is Monday locally: a new week
    expect(weekOf(new Date('2026-12-21T03:00:00Z')).days[0]).toBe('2026-12-21');
  });

  it('a Monday at 00:30 local time belongs to the week starting that day', () => {
    expect(weekOf(new Date('2026-12-14T03:30:00Z')).days[0]).toBe('2026-12-14');
  });

  it('counts calendar days between dates', () => {
    expect(daysBetween('2026-12-13', '2026-12-14')).toBe(1);
    expect(daysBetween('2026-11-30', '2026-12-14')).toBe(14);
  });
});
