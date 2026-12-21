import { useCallback, useEffect, useRef, useState } from "react";
import { readSummaries, type Collection } from "@/lib/entries";
import type { Summary } from "@/types";

type Catalog = {
  items: Summary[];
  loading: boolean;
  error: string;
};

const empty: Catalog = { items: [], loading: false, error: "" };

export function useCatalog(collection: Collection) {
  const [data, setData] = useState({ ...empty, loading: true });
  const controller = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setData((old) => ({ ...old, loading: !old.items.length, error: "" }));
    try {
      const items = await readSummaries(collection, request.signal);
      if (!request.signal.aborted)
        setData({ items, loading: false, error: "" });
    } catch (e) {
      if (!request.signal.aborted)
        setData((old) => ({
          ...old,
          loading: false,
          error: (e as Error).message,
        }));
    }
  }, [collection]);
  useEffect(() => {
    void refresh();
    return () => controller.current?.abort();
  }, [refresh]);
  return { ...data, refresh };
}

// Share the same literal full-text search between each listing and the palette.
// Abort on a new keystroke so a late result can never replace a newer one.
export function useSearch(query: string, scope: Collection | "all") {
  const q = query.trim();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ ...empty, key: "" });
  const key = JSON.stringify([scope, q, attempt]);
  useEffect(() => {
    if (!q) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const sources: Collection[] =
          scope === "all" ? ["articles", "threads"] : [scope];
        const pages = await Promise.all(
          sources.map((name) => readSummaries(name, controller.signal, q)),
        );
        if (!controller.signal.aborted)
          setResult({ ...empty, items: pages.flat(), key });
      } catch (e) {
        if (!controller.signal.aborted)
          setResult({ ...empty, error: (e as Error).message, key });
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, q, scope]);
  return {
    ...(q && key === result.key ? result : { ...empty, loading: !!q }),
    retry: () => setAttempt((v) => v + 1),
  };
}
