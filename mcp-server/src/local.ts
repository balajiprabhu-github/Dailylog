// Local run against your real Firestore, read-only.
// Needs: GOOGLE_APPLICATION_CREDENTIALS (or `gcloud auth application-default login`),
// GCLOUD_PROJECT=dailylog-f39ec, OWNER_UID, DAILYPAL_MCP_TOKEN.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createApp } from './app.js';
import { FirestoreSource } from './firestore.js';

initializeApp({ projectId: process.env.GCLOUD_PROJECT });
const app = createApp({
  source: new FirestoreSource(getFirestore(), process.env.OWNER_UID ?? ''),
  token: process.env.DAILYPAL_MCP_TOKEN ?? '',
  timeZone: process.env.TIMEZONE ?? 'Asia/Kolkata',
});
const port = Number(process.env.PORT ?? 8787);
app.listen(port, '127.0.0.1', () => {
  console.log(`Daily Pal MCP on http://127.0.0.1:${port}/mcp`);
});
