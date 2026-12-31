"use client";

import { useCallback, useEffect, useState } from "react";

export async function loadRecords<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const records: T[] = [];
  const separator = path.includes("?") ? "&" : "?";
  let total = Infinity;
  while (records.length < total) {
    const response = await fetch(`/api/${path}${separator}take=200&skip=${records.length}`, { signal });
    if (!response.ok) throw new Error("Unable to load records.");
    const data = await response.json();
    if (!Array.isArray(data.items)) throw new Error("Unexpected record list.");
    if (!data.items.length) break;
    records.push(...data.items);
    total = Math.min(total, data.total ?? records.length);
  }
  return records;
}

export function useRecordList<T>(path: string, enabled = true) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    setItems([]);
    const timer = setTimeout(() => {
      loadRecords<T>(path, controller.signal)
        .then(rows => { if (!controller.signal.aborted) setItems(rows); })
        .catch(() => { if (!controller.signal.aborted) setFailed(true); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, path.includes("search=") ? 180 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, path, revision]);

  return { items, loading, failed, refresh };
}
