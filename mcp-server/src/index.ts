import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { defineSecret, defineString } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import { createApp } from './app.js';
import { FirestoreSource } from './firestore.js';

// Secret Manager secret: a long random string only you know.
const MCP_TOKEN = defineSecret('DAILYPAL_MCP_TOKEN');
// Your Firebase Auth uid (Firebase console > Authentication > Users).
const OWNER_UID = defineString('OWNER_UID');
const TIMEZONE = defineString('TIMEZONE', { default: 'Asia/Kolkata' });

initializeApp();

let app: ReturnType<typeof createApp> | null = null;

export const dailypalMcp = onRequest(
  {
    region: 'asia-south1',
    secrets: [MCP_TOKEN],
    maxInstances: 2,
    concurrency: 20,
    memory: '256MiB',
    timeoutSeconds: 30,
    invoker: 'public', // reachable by Claude; the token check in app.ts guards every request
  },
  (req, res) => {
    if (!app) {
      app = createApp({
        source: new FirestoreSource(getFirestore(), OWNER_UID.value()),
        token: MCP_TOKEN.value(),
        timeZone: TIMEZONE.value(),
      });
    }
    return app(req, res);
  }
);
