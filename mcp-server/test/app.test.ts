import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { DailyPalSource } from '../src/types.js';
import { fakeSource } from './fixtures.js';

const TOKEN = 'test-token-0123456789-abcdefghijklmnop';
let server: Server;
let base: string;
const calls: string[] = [];

beforeAll(async () => {
  const inner = fakeSource();
  const source: DailyPalSource = {
    getLogData: () => (calls.push('getLogData'), inner.getLogData()),
    getHousehold: () => (calls.push('getHousehold'), inner.getHousehold()),
  };
  const app = createApp({ source, token: TOKEN, timeZone: 'Asia/Kolkata', now: () => new Date('2026-12-13T04:45:00Z') });
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

const HEADERS = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };

async function rpc(path: string, body: unknown, extra: Record<string, string> = {}) {
  const res = await fetch(base + path, { method: 'POST', headers: { ...HEADERS, ...extra }, body: JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const listTools = { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} };
const call = (name: string, args: Record<string, unknown> = {}) => ({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name, arguments: args } });

describe('auth', () => {
  it('rejects requests without a token', async () => {
    expect((await rpc('/mcp', listTools)).status).toBe(401);
    expect(calls).toEqual([]);
  });
  it('rejects a wrong bearer token and a wrong path token', async () => {
    expect((await rpc('/mcp', listTools, { authorization: 'Bearer nope' })).status).toBe(401);
    expect((await rpc('/mcp/nope', listTools)).status).toBe(401);
  });
  it('refuses to start with a short token', () => {
    expect(() => createApp({ source: fakeSource(), token: 'short', timeZone: 'UTC' })).toThrow();
  });
  it('rejects GET even with a token (stateless)', async () => {
    const res = await fetch(`${base}/mcp/${TOKEN}`);
    expect(res.status).toBe(405);
  });
});

describe('tools', () => {
  it('lists four read-only tools', async () => {
    const { status, body } = await rpc('/mcp', listTools, { authorization: `Bearer ${TOKEN}` });
    expect(status).toBe(200);
    const tools = body.result.tools as { name: string; annotations: { readOnlyHint: boolean } }[];
    expect(tools.map((t) => t.name).sort()).toEqual(['get_day', 'get_range_summary', 'get_routines', 'get_today_progress']);
    expect(tools.every((t) => t.annotations.readOnlyHint)).toBe(true);
  });

  it('answers get_today_progress through the path token', async () => {
    const { body } = await rpc(`/mcp/${TOKEN}`, call('get_today_progress'));
    const out = JSON.parse(body.result.content[0].text);
    expect(out.date).toBe('2026-12-13');
    expect(out.localTime).toBe('10:15');
    expect(out.loggedElapsedSlots).toBe(1);
  });

  it('validates dates', async () => {
    const { body } = await rpc(`/mcp/${TOKEN}`, call('get_day', { date: '2026-02-30' }));
    expect(body.result.isError).toBe(true);
  });

  it('caps range length', async () => {
    const { body } = await rpc(`/mcp/${TOKEN}`, call('get_range_summary', { start_date: '2026-01-01', end_date: '2026-12-31' }));
    expect(body.result.isError).toBe(true);
  });

  it('returns routines without the partner\'s data', async () => {
    const { body } = await rpc(`/mcp/${TOKEN}`, call('get_routines'));
    const text = body.result.content[0].text as string;
    expect(JSON.parse(text).done).toBe(1);
    expect(text).not.toContain('partner');
  });
});
