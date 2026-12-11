import { describe, expect, it } from 'vitest';
import { generateInviteCode, generatePin, nicknameKey, normalizeInviteCode } from './codes.js';

describe('generateInviteCode', () => {
  it('has 6 characters from the unambiguous alphabet', () => {
    for (let i = 0; i < 200; i++) {
      expect(generateInviteCode()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    }
  });
});

describe('normalizeInviteCode', () => {
  it('removes spaces and upper-cases', () => {
    expect(normalizeInviteCode(' k7m pq3 ')).toBe('K7MPQ3');
  });
});

describe('nicknameKey', () => {
  it('ignores case, outer spaces and repeated inner spaces', () => {
    expect(nicknameKey('  Ana   Lia ')).toBe(nicknameKey('ana lia'));
  });

  it('treats composed and decomposed accents as the same', () => {
    expect(nicknameKey('José')).toBe(nicknameKey('José'));
  });
});

describe('generatePin', () => {
  it('always has 4 digits, keeping leading zeros', () => {
    for (let i = 0; i < 200; i++) {
      expect(generatePin()).toMatch(/^\d{4}$/);
    }
  });
});
