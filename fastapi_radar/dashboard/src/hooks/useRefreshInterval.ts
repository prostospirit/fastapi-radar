import { useState, useCallback } from "react";

export const REFRESH_INTERVAL_STORAGE_KEY = "radar-refresh-interval";
export const DEFAULT_REFRESH_INTERVAL = 5000;
export const VALID_REFRESH_INTERVALS = [0, 5000, 10000, 30000] as const;

function readStoredInterval(): number {
  try {
    const saved = localStorage.getItem(REFRESH_INTERVAL_STORAGE_KEY);
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if ((VALID_REFRESH_INTERVALS as readonly number[]).includes(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore localStorage errors
  }
  return DEFAULT_REFRESH_INTERVAL;
}

export function useRefreshInterval() {
  const [refreshInterval, setRefreshIntervalState] =
    useState(readStoredInterval);

  const setRefreshInterval = useCallback((value: number) => {
    setRefreshIntervalState(value);
    try {
      localStorage.setItem(REFRESH_INTERVAL_STORAGE_KEY, String(value));
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const refetchInterval: number | false =
    refreshInterval > 0 ? refreshInterval : false;

  return { refreshInterval, setRefreshInterval, refetchInterval };
}
