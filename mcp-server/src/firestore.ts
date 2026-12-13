import type { Firestore } from 'firebase-admin/firestore';
import { normalizeHousehold, normalizeLogData } from './normalize.js';
import type { DailyPalSource } from './types.js';

/**
 * Read-only Firestore access for exactly one user. The Admin SDK bypasses
 * security rules, so this class is the boundary: it only ever calls get() on
 * users/{ownerUid} and on households where ownerUid is a member. It never writes.
 */
export class FirestoreSource implements DailyPalSource {
  constructor(
    private readonly db: Firestore,
    private readonly ownerUid: string
  ) {
    if (!ownerUid) throw new Error('OWNER_UID is required.');
  }

  async getLogData() {
    const snap = await this.db.collection('users').doc(this.ownerUid).get();
    return normalizeLogData(snap.exists ? snap.data() : undefined);
  }

  async getHousehold() {
    const q = await this.db
      .collection('households')
      .where('memberIds', 'array-contains', this.ownerUid)
      .limit(1)
      .get();
    if (q.empty) return null;
    return normalizeHousehold(q.docs[0].data(), this.ownerUid);
  }
}
