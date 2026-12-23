import { describe, expect, it } from 'vitest';
import { daysBetween, localDate, playedWeekDays, weekOf } from './week.js';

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

describe('playedWeekDays: the days of the week on the start screen', () => {
  // the week of Monday 14 to Sunday 20 December 2026, São Paulo time
  const week = weekOf(new Date('2026-12-16T18:00:00Z'));

  it('an empty week has no day', () => {
    expect(playedWeekDays(week, [])).toEqual([false, false, false, false, false, false, false]);
  });

  it('two rounds on the same day count one day', () => {
    const wednesday = [new Date('2026-12-16T12:00:00Z'), new Date('2026-12-16T22:00:00Z')];
    expect(playedWeekDays(week, wednesday)).toEqual([false, false, true, false, false, false, false]);
  });

  it('Sunday 23:59 in São Paulo is Sunday of this week; Monday 00:00 is the next week', () => {
    const sunday2359 = new Date('2026-12-21T02:59:00Z');
    const monday0000 = new Date('2026-12-21T03:00:00Z');
    expect(playedWeekDays(week, [sunday2359])).toEqual([false, false, false, false, false, false, true]);
    expect(playedWeekDays(week, [monday0000])).toEqual([false, false, false, false, false, false, false]);
    expect(playedWeekDays(weekOf(monday0000), [monday0000])[0]).toBe(true);
  });

  it('Monday 00:00 in São Paulo (03:00 UTC) is the first day; the minute before belongs to the week before', () => {
    expect(playedWeekDays(week, [new Date('2026-12-14T03:00:00Z')])[0]).toBe(true);
    expect(playedWeekDays(week, [new Date('2026-12-14T02:59:00Z')])).toEqual(Array(7).fill(false));
  });
});
