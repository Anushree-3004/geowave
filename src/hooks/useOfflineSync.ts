import {useEffect, useState} from 'react';
import {startSyncListener, getPendingSyncCount} from '../services/sync.service';

export function useOfflineSync() {
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    // Check initial pending count
    setPendingCount(getPendingSyncCount());

    // Start listening for connectivity changes
    const unsubscribe = startSyncListener();

    // Periodically check pending count
    const interval = setInterval(() => {
      setPendingCount(getPendingSyncCount());
    }, 10000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  return {pendingCount};
}
