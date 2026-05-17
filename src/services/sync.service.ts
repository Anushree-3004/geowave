import NetInfo from '@react-native-community/netinfo';
import {storage, OFFLINE_QUEUE_KEY} from '../storage/mmkv';
import {firestore} from '../config/firebase';
import firebaseFirestore from '@react-native-firebase/firestore';
import type {OfflineQueueItem} from '../types';

const MAX_RETRIES = 5;
let isSyncing = false;

/**
 * Start listening for connectivity changes and flush offline queue when online.
 */
export function startSyncListener(): () => void {
  return NetInfo.addEventListener(state => {
    if (state.isConnected && !isSyncing) {
      flushOfflineQueue();
    }
  });
}

/**
 * Process all pending offline queue items in chronological order.
 */
export async function flushOfflineQueue(): Promise<void> {
  if (isSyncing) {
    return;
  }
  isSyncing = true;

  try {
    const raw = storage.getString(OFFLINE_QUEUE_KEY);
    if (!raw) {
      return;
    }

    const queue: OfflineQueueItem[] = JSON.parse(raw);
    if (queue.length === 0) {
      return;
    }

    // Sort by timestamp to maintain order
    queue.sort((a, b) => a.timestamp - b.timestamp);

    const failed: OfflineQueueItem[] = [];

    for (const item of queue) {
      try {
        await processQueueItem(item);
      } catch (err) {
        item.retryCount += 1;
        if (item.retryCount < MAX_RETRIES) {
          failed.push(item);
        } else {
          console.error(
            `[GeoTrack Sync] Dropping item after ${MAX_RETRIES} retries:`,
            item.id,
          );
        }
      }
    }

    // Save remaining failed items back to queue
    storage.set(OFFLINE_QUEUE_KEY, JSON.stringify(failed));
  } finally {
    isSyncing = false;
  }
}

async function processQueueItem(item: OfflineQueueItem): Promise<void> {
  const now = firebaseFirestore.FieldValue.serverTimestamp();

  if (item.operation === 'create') {
    const ref = await firestore.collection(item.collection).add({
      ...item.data,
      checkInTime: firebaseFirestore.Timestamp.fromMillis(
        item.data.checkInTime as number,
      ),
      synced: true,
      createdAt: now,
      updatedAt: now,
    });
    await ref.update({attendanceId: ref.id});
  } else if (item.operation === 'update') {
    // Find the open attendance record to update
    const {userId, locationId, checkOutTime, durationMinutes, status} =
      item.data as {
        userId: string;
        locationId: string;
        checkOutTime: number;
        durationMinutes: number;
        status: string;
      };

    const snapshot = await firestore
      .collection('attendance')
      .where('userId', '==', userId)
      .where('locationId', '==', locationId)
      .where('checkOutTime', '==', null)
      .limit(1)
      .get();

    if (!snapshot.empty) {
      const docId = snapshot.docs[0].id;
      await firestore.collection('attendance').doc(docId).update({
        checkOutTime: firebaseFirestore.Timestamp.fromMillis(checkOutTime),
        durationMinutes,
        status,
        synced: true,
        updatedAt: now,
      });
    }
  }
}

/**
 * Get count of items pending sync.
 */
export function getPendingSyncCount(): number {
  const raw = storage.getString(OFFLINE_QUEUE_KEY);
  if (!raw) {
    return 0;
  }
  try {
    return JSON.parse(raw).length;
  } catch {
    return 0;
  }
}
