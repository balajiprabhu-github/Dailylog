import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { DailyPalSource } from './types.js';
import { buildDay, buildProgress, buildRangeSummary } from './metrics.js';
import { buildRoutines } from './routines.js';
import { daysBetweenInclusive, isValidDate, nowInZone, shiftDate } from './time.js';

export interface ServerOptions {
  source: DailyPalSource;
  timeZone: string;
  /** Injected for tests. */
  now?: () => Date;
}

const MAX_RANGE_DAYS = 92;

const dateArg = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .describe('Date as YYYY-MM-DD. Leave out for today in the owner\'s time zone.');

function json(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] };
}

function fail(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

/** Builds a fresh MCP server. Every tool only reads. */
export function createDailyPalServer({ source, timeZone, now = () => new Date() }: ServerOptions): McpServer {
  const server = new McpServer(
    { name: 'daily-pal', version: '0.1.0' },
    {
      instructions:
        'Read-only access to the owner\'s Daily Pal log: an hourly record of what they planned, what they did, ' +
        'focus level (High Focus counts toward focus hours), habit alignment (Aligned / Neutral / Flaw / Leak) and ' +
        `a daily retrospection. Dates are local days in ${timeZone}. Start with get_today_progress for "how is my day going".`,
    }
  );

  const today = () => nowInZone(timeZone, now()).date;

  server.registerTool(
    'get_today_progress',
    {
      title: 'Today so far',
      description:
        'How today is going right now: hours logged vs elapsed, focus hours vs target, leak hours, ' +
        'planned vs actual for each hour that has passed, hours left unlogged, and what is planned next.',
      inputSchema: {},
      annotations: READ_ONLY,
    },
    async () => {
      const t = nowInZone(timeZone, now());
      const data = await source.getLogData();
      return json(buildProgress(data, t.date, t.hour, t.minute));
    }
  );

  server.registerTool(
    'get_day',
    {
      title: 'Day log',
      description:
        'The full hourly log for one day: planned item, task, categories, focus, alignment and notes per hour, ' +
        'the day\'s scorecard, and the retrospection (top win, bottleneck, tomorrow\'s adjustment).',
      inputSchema: { date: dateArg },
      annotations: READ_ONLY,
    },
    async ({ date }) => {
      const d = date ?? today();
      if (!isValidDate(d)) return fail(`"${d}" is not a valid date. Use YYYY-MM-DD.`);
      return json(buildDay(await source.getLogData(), d));
    }
  );

  server.registerTool(
    'get_range_summary',
    {
      title: 'Summary for a date range',
      description:
        `Totals and per-day scorecards between two dates (at most ${MAX_RANGE_DAYS} days): focus hours, leak hours, ` +
        'alignment %, days hitting the focus target, hours by category, and the hours and categories where leaks happen most.',
      inputSchema: {
        start_date: dateArg.describe('First day, YYYY-MM-DD. Leave out for 6 days before end_date.'),
        end_date: dateArg.describe('Last day, YYYY-MM-DD. Leave out for today.'),
        include_reflections: z
          .boolean()
          .optional()
          .describe('Also return each day\'s retrospection text. Default false.'),
      },
      annotations: READ_ONLY,
    },
    async ({ start_date, end_date, include_reflections }) => {
      const end = end_date ?? today();
      const start = start_date ?? shiftDate(end, -6);
      if (!isValidDate(start) || !isValidDate(end)) return fail('Dates must be valid YYYY-MM-DD.');
      if (start > end) return fail('start_date must be on or before end_date.');
      if (daysBetweenInclusive(start, end) > MAX_RANGE_DAYS) {
        return fail(`The range can be at most ${MAX_RANGE_DAYS} days.`);
      }
      return json(buildRangeSummary(await source.getLogData(), start, end, include_reflections ?? false));
    }
  );

  server.registerTool(
    'get_routines',
    {
      title: 'Routine check-ins',
      description:
        'The owner\'s own routine check-ins from the Partner Routines tab for one day (done / missed / n/a / not checked), ' +
        'plus done and missed counts for the days before it.',
      inputSchema: {
        date: dateArg,
        lookback_days: z.number().int().min(1).max(31).optional().describe('How many days of history, default 7.'),
      },
      annotations: READ_ONLY,
    },
    async ({ date, lookback_days }) => {
      const d = date ?? today();
      if (!isValidDate(d)) return fail(`"${d}" is not a valid date. Use YYYY-MM-DD.`);
      const household = await source.getHousehold();
      if (!household) return json({ found: false, message: 'No household is set up in Daily Pal yet.' });
      return json(buildRoutines(household, d, lookback_days ?? 7));
    }
  );

  return server;
}
