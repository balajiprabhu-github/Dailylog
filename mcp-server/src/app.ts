import express, { type Request, type Response } from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { bearerFrom, MIN_TOKEN_LENGTH, tokenMatches } from './auth.js';
import { createDailyPalServer } from './server.js';
import type { DailyPalSource } from './types.js';

export interface AppOptions {
  source: DailyPalSource;
  /** Owner-only secret. Requests must present it. */
  token: string;
  timeZone: string;
  now?: () => Date;
}

/**
 * HTTP app for the MCP endpoint. Two ways to present the secret:
 *  - `Authorization: Bearer <token>` on POST /mcp   (Claude Code, Claude Desktop, curl)
 *  - the secret as the last path segment: POST /mcp/<token>
 *    (claude.ai custom connectors, which can't send custom headers)
 * Stateless: a new MCP server and transport per request, no sessions kept.
 */
export function createApp({ source, token, timeZone, now }: AppOptions) {
  if (!token || token.length < MIN_TOKEN_LENGTH) {
    throw new Error(`MCP token must be at least ${MIN_TOKEN_LENGTH} characters.`);
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/healthz', (_req, res) => {
    res.json({ ok: true });
  });

  const handle = async (req: Request, res: Response, presented: string | undefined) => {
    if (!tokenMatches(presented, token)) {
      res.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: 'Unauthorized' }, id: null });
      return;
    }
    if (req.method !== 'POST') {
      // Stateless server: no SSE stream to resume and no session to delete.
      res.status(405).set('Allow', 'POST').json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Method not allowed' },
        id: null,
      });
      return;
    }
    const server = createDailyPalServer({ source, timeZone, now });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on('close', () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      console.error('MCP request failed', err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal error' }, id: null });
      }
    }
  };

  app.all('/mcp', (req, res) => handle(req, res, bearerFrom(req.header('authorization'))));
  app.all('/mcp/:token', (req, res) => handle(req, res, String(req.params.token)));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  return app;
}
