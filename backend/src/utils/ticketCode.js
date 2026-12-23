import { randomInt } from 'node:crypto';

// No 0/O or 1/I, so a code is easy to read aloud from a printed ticket
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const TICKET_CODE_REGEX = /^FM-\d{4}-[2-9A-HJ-NP-Z]{6}$/;

export function generateTicketCode(date = new Date()) {
  const suffix = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `FM-${date.getFullYear()}-${suffix}`;
}
