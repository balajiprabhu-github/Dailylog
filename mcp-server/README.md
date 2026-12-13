# Daily Pal MCP server

A small, **read-only** [MCP](https://modelcontextprotocol.io) server that lets Claude read your Daily Pal log, so it can see how your day is going.

It runs as one Firebase Cloud Function in the same Firebase project as the app (`dailylog-f39ec`). It reads with the Firebase Admin SDK, so the web app's Firestore rules don't change, and the database is never exposed: the function only ever reads `users/{OWNER_UID}` and the household you belong to, and every request must carry your secret token.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_today_progress` | Today so far: hours logged vs elapsed, focus hours vs target, leak hours, planned vs actual for each hour that has passed, hours still unlogged, and what's planned next. |
| `get_day` | One day's full hourly log (planned, task, categories, focus, alignment, notes), its scorecard, and the retrospection. |
| `get_range_summary` | Totals and per-day scorecards for up to 92 days: focus hours, leak hours, alignment %, days hitting the focus target, hours by category, top leak hours and categories. Optional reflections. |
| `get_routines` | Your own check-ins from Partner Routines for a day, plus done/missed counts for the days before. Your partner's check-ins, names and emails are dropped before anything leaves the server. |

All tools are marked `readOnlyHint`. There are no write tools. Dates are local days in `TIMEZONE` (default `Asia/Kolkata`).

## How auth works

There is one owner and one secret token (at least 32 characters), kept in Google Secret Manager. A request is served only if it presents the token, in one of two ways:

- `Authorization: Bearer <token>` on `POST /mcp` (Claude Code, Claude Desktop config, curl)
- as the last path segment: `POST /mcp/<token>` (claude.ai custom connectors can't send custom headers, so the secret goes in the URL)

The URL form is a "secret link": treat the whole URL like a password. Cloud Run request logs in your own project record the path, so anyone with Logs Viewer on your project could see it. If you ever leak it, set a new secret and redeploy (step 5) and the old URL stops working.

The server is stateless: no sessions, `GET` and `DELETE` return 405.

## Deploy (one time)

Needs: the Firebase project on the **Blaze** (pay-as-you-go) plan, which Cloud Functions require. A personal MCP server like this stays far inside the free tier; `maxInstances` is capped at 2.

1. Install the CLI and sign in: `npm i -g firebase-tools && firebase login`
2. Find your uid: Firebase console > Authentication > Users > copy the **User UID** for your Google account.
3. From the repo root, pick the project: `firebase use dailylog-f39ec`
4. Install and test:
   ```bash
   cd mcp-server
   npm ci
   npm test
   cd ..
   ```
5. Create the secret (paste a long random value when asked; one way to make one is `openssl rand -hex 32`):
   ```bash
   firebase functions:secrets:set DAILYPAL_MCP_TOKEN
   ```
6. Deploy only this function (this doesn't touch hosting or Firestore rules):
   ```bash
   firebase deploy --only functions:dailypal-mcp
   ```
   The first deploy asks for `OWNER_UID` (paste your uid) and `TIMEZONE` (press Enter for `Asia/Kolkata`) and saves them in `mcp-server/.env.dailylog-f39ec`. That file holds no secrets; commit it or keep it local.
7. Note the function URL it prints, e.g. `https://asia-south1-dailylog-f39ec.cloudfunctions.net/dailypalMcp`. Check it's up: `curl <URL>/healthz` should return `{"ok":true}`.

## Connect it to Claude

**claude.ai / Claude apps (custom connector):** Settings > Connectors > Add custom connector. Name it "Daily Pal" and use
`<function URL>/mcp/<your token>` as the URL. Leave the OAuth fields empty.

**Claude Code:**
```bash
claude mcp add --transport http daily-pal <function URL>/mcp --header "Authorization: Bearer <your token>"
```

Then ask something like "How's my day going?" or "Summarize my focus and leaks this week."

## Local run

```bash
cd mcp-server
gcloud auth application-default login     # or set GOOGLE_APPLICATION_CREDENTIALS
GCLOUD_PROJECT=dailylog-f39ec OWNER_UID=<uid> DAILYPAL_MCP_TOKEN=<token> npm run dev
# http://127.0.0.1:8787/mcp
```

## Layout

- `src/index.ts`: the Cloud Function (`dailypalMcp`, region `asia-south1`)
- `src/app.ts`: HTTP app and token check
- `src/server.ts`: MCP tools
- `src/firestore.ts`: the only code that touches Firestore; `get()` calls only
- `src/metrics.ts`, `src/routines.ts`: scorecard math, matching the web app's `src/utils/metrics.ts`
- `test/`: unit tests and an end-to-end test over HTTP with a fake data source

## Ideas for later

- OAuth (Google sign-in) instead of a secret URL, so the token never sits in a URL.
- A `get_month` tool mirroring the Monthly Analysis tab.
