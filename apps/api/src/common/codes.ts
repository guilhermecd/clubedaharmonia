import { randomInt } from 'node:crypto';

/** Letters and digits that are hard to confuse when read aloud or typed (no 0/O, 1/I/L). */
const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Random class invite code, e.g. "K7MPQ3". */
export function generateInviteCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)];
  }
  return code;
}

/** Invite code as typed by a student: spaces removed, upper case. */
export function normalizeInviteCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase();
}

/** Key that makes nicknames unique in a class: trimmed, single spaces, lower case, NFC. */
export function nicknameKey(nickname: string): string {
  return nickname.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
}

/** Random 4-digit PIN, e.g. "0427". */
export function generatePin(): string {
  return randomInt(10_000).toString().padStart(4, '0');
}
