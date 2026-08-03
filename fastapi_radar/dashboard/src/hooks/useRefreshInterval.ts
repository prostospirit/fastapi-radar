import { useState, useCallback } from "react";

const STORAGE_KEY = "radar-refresh-interval";
const DEFAULT_INTERVAL = 5000;
const VALID_INTERVALS = [0, 5000, 10000, 30000] as const;

function readStoredInterval(): number {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if ((VALID_INTERVALS as readonly number[]).includes(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore localStorage errors
  }
  return DEFAULT_INTERVAL;
}

export function useRefreshInterval() {
  const [refreshInterval, setRefreshIntervalState] =
    useState(readStoredInterval);

  const setRefreshInterval = useCallback((value: number) => {
    setRefreshIntervalState(value);
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const refetchInterval = refreshInterval > 0 ? refreshInterval : false;

  return { refreshInterval, setRefreshInterval, refetchInterval };
}
