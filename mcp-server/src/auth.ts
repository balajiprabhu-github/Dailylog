import { createHash, timingSafeEqual } from 'node:crypto';

export const MIN_TOKEN_LENGTH = 32;

function digest(s: string): Buffer {
  return createHash('sha256').update(s, 'utf8').digest();
}

/** Constant-time comparison that also hides the expected token's length. */
export function tokenMatches(presented: string | undefined, expected: string): boolean {
  if (!presented || expected.length < MIN_TOKEN_LENGTH) return false;
  return timingSafeEqual(digest(presented), digest(expected));
}

export function bearerFrom(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const m = /^Bearer\s+(.+)$/i.exec(header.trim());
  return m?.[1]?.trim();
}
