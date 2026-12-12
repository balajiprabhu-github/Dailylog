import {
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithPopup,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

export const GOOGLE_CALENDAR_SCOPE =
  'https://www.googleapis.com/auth/calendar.readonly';

const TOKEN_STORAGE_KEY = 'dailylog_gcal_token';
const TOKEN_EXPIRY_KEY = 'dailylog_gcal_token_exp';
const TOKEN_TTL_MS = 50 * 60 * 1000; // 50 minutes

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  startMs: number;
  endMs: number;
}

interface RawCalendarListResponse {
  items?: Array<{
    id?: string;
    primary?: boolean;
    selected?: boolean;
  }>;
}

interface RawCalendarEventsResponse {
  items?: Array<{
    id?: string;
    status?: string;
    summary?: string;
    start?: { dateTime?: string; date?: string };
    end?: { dateTime?: string; date?: string };
  }>;
}

function getCachedToken(): string | null {
  try {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    const exp = Number(sessionStorage.getItem(TOKEN_EXPIRY_KEY) ?? '0');
    if (token && exp > Date.now()) {
      return token;
    }
    clearCachedToken();
    return null;
  } catch {
    return null;
  }
}

function setCachedToken(token: string): void {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    sessionStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + TOKEN_TTL_MS));
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export function clearCachedToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export async function requestGoogleCalendarToken(): Promise<string> {
  if (!auth) {
    throw new Error('Firebase Auth is not configured.');
  }

  const provider = new GoogleAuthProvider();
  provider.addScope(GOOGLE_CALENDAR_SCOPE);
  const params: Record<string, string> = {
    prompt: 'consent',
    include_granted_scopes: 'true',
  };
  if (auth.currentUser?.email) {
    params.login_hint = auth.currentUser.email;
  }
  provider.setCustomParameters(params);

  const result = auth.currentUser
    ? await reauthenticateWithPopup(auth.currentUser, provider)
    : await signInWithPopup(auth, provider);

  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;
  if (!token) {
    throw new Error(
      'Could not obtain Google Calendar access token. Please allow calendar access when prompted.'
    );
  }
  setCachedToken(token);
  return token;
}

async function getValidCalendarToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    const cached = getCachedToken();
    if (cached) return cached;
  }
  return requestGoogleCalendarToken();
}

async function fetchEventsWithToken(
  token: string,
  date: string
): Promise<GoogleCalendarEvent[]> {
  const [y, m, d] = date.split('-').map(Number);
  const timeMin = new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
  const timeMax = new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();

  let calendarIds: string[] = ['primary'];
  const listRes = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader',
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (listRes.status === 401) {
    throw new Error('UNAUTHORIZED');
  }

  if (listRes.ok) {
    const listData = (await listRes.json()) as RawCalendarListResponse;
    const selectedIds = (listData.items ?? [])
      .filter((c) => c.id && (c.selected !== false || c.primary))
      .map((c) => c.id as string);
    if (selectedIds.length > 0) {
      calendarIds = selectedIds;
    }
  }

  const allEvents: GoogleCalendarEvent[] = [];
  const seenKeys = new Set<string>();

  await Promise.all(
    calendarIds.map(async (calId) => {
      const url = new URL(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
          calId
        )}/events`
      );
      url.searchParams.set('timeMin', timeMin);
      url.searchParams.set('timeMax', timeMax);
      url.searchParams.set('singleEvents', 'true');
      url.searchParams.set('orderBy', 'startTime');
      url.searchParams.set('maxResults', '100');

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        throw new Error('UNAUTHORIZED');
      }
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        if (res.status === 403) {
          throw new Error(
            'Google Calendar API access denied (403). Ensure the Google Calendar API is enabled in your Google Cloud project.'
          );
        }
        throw new Error(
          `Google Calendar request failed (${res.status}): ${errBody || res.statusText}`
        );
      }

      const data = (await res.json()) as RawCalendarEventsResponse;
      for (const item of data.items ?? []) {
        if (item.status === 'cancelled') continue;
        const startDt = item.start?.dateTime;
        const endDt = item.end?.dateTime;
        // Skip all-day events without dateTime
        if (!startDt || !endDt) continue;

        const startMs = Date.parse(startDt);
        const endMs = Date.parse(endDt);
        if (Number.isNaN(startMs) || Number.isNaN(endMs)) continue;

        const summary = (item.summary ?? 'Untitled event').trim() || 'Untitled event';
        const dedupeKey = `${summary}|${startMs}|${endMs}`;
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);

        allEvents.push({
          id: item.id ?? dedupeKey,
          summary,
          startMs,
          endMs,
        });
      }
    })
  );

  return allEvents.sort((a, b) => a.startMs - b.startMs);
}

export async function fetchGoogleCalendarEventsForDate(
  date: string
): Promise<GoogleCalendarEvent[]> {
  let token = await getValidCalendarToken(false);
  try {
    return await fetchEventsWithToken(token, date);
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      clearCachedToken();
      token = await getValidCalendarToken(true);
      return await fetchEventsWithToken(token, date);
    }
    throw err;
  }
}

function parseTime12h(label: string): { hour24: number; minute: number } | null {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === 'AM') {
    if (hour === 12) hour = 0;
  } else {
    if (hour !== 12) hour += 12;
  }
  return { hour24: hour, minute };
}

export function parseHourSlotRange(
  hourSlot: string,
  date: string
): { startMs: number; endMs: number } | null {
  const parts = hourSlot.split('-').map((p) => p.trim());
  if (parts.length !== 2) return null;
  const start = parseTime12h(parts[0]);
  const end = parseTime12h(parts[1]);
  if (!start || !end) return null;

  const [y, m, d] = date.split('-').map(Number);
  const startMs = new Date(y, m - 1, d, start.hour24, start.minute, 0, 0).getTime();
  let endMs = new Date(y, m - 1, d, end.hour24, end.minute, 0, 0).getTime();
  if (endMs <= startMs) {
    endMs += 24 * 60 * 60 * 1000;
  }
  return { startMs, endMs };
}

function formatCompactTime(ms: number): string {
  const d = new Date(ms);
  const h = d.getHours();
  const m = d.getMinutes();
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0
    ? `${h12}${suffix}`
    : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

function formatEventRange(ev: GoogleCalendarEvent): string {
  if (ev.endMs <= ev.startMs) {
    return `${ev.summary} (${formatCompactTime(ev.startMs)})`;
  }
  return `${ev.summary} (${formatCompactTime(ev.startMs)}–${formatCompactTime(ev.endMs)})`;
}

export function mapCalendarEventsToSlotPlans(
  events: GoogleCalendarEvent[],
  hourSlots: string[],
  date: string
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const slot of hourSlots) {
    const range = parseHourSlotRange(slot, date);
    if (!range) {
      result[slot] = '';
      continue;
    }

    const matching = events.filter((ev) => {
      if (ev.endMs <= ev.startMs) {
        return ev.startMs >= range.startMs && ev.startMs < range.endMs;
      }
      return ev.startMs < range.endMs && ev.endMs > range.startMs;
    });

    result[slot] = matching.map(formatEventRange).join(' · ');
  }

  return result;
}
