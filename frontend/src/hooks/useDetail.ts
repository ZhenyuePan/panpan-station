import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Entry, type Reply } from "@/types";

type Detail = { entry: Entry; replies: Reply[] };

export function useDetail(id: string | null) {
  const [data, setData] = useState<{
    id: string;
    detail: Detail | null;
    error: string;
  }>();
  const request = useRef<AbortController | null>(null);
  const activeId = useRef<string | null>(null);
  const reload = useCallback(async (key: string) => {
    if (key !== activeId.current) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setData((old) => (old?.id === key && !old.error ? old : undefined));
    try {
      const detail = await api<Detail>("/entries/" + encodeURIComponent(key), {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setData({ id: key, detail, error: "" });
    } catch (e) {
      if (!controller.signal.aborted)
        setData({ id: key, detail: null, error: (e as Error).message });
    }
  }, []);
  useEffect(() => {
    activeId.current = id;
    if (id) void reload(id);
    else setData(undefined);
    return () => {
      request.current?.abort();
      activeId.current = null;
    };
  }, [id, reload]);
  return {
    detail: data?.id === id ? data.detail : null,
    detailError: data?.id === id ? data.error : "",
    getDetail: reload,
  };
}
