import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { entryUrl } from "@/lib/entries";
import {
  arrivalMode,
  defaultFilters,
  routeFromUrl,
  sectionUrl,
  type Filters,
  type Navigate,
} from "@/lib/routes";
import type { Section } from "@/types";

const current = () => routeFromUrl(new URL(location.href));

function push(url: string, state = {}) {
  history.replaceState({ ...history.state, scroll: window.scrollY }, "");
  history.pushState(state, "", url);
  window.scrollTo({ top: 0, behavior: "instant" });
}

// The destination owns restoration because lazy routes can mount well after
// popstate. Wait for the filtered list or the rendered article, not a timer.
export function useRestoreScroll(ready: boolean) {
  const [position] = useState<number>(() => history.state?.scroll || 0);
  const [restored, setRestored] = useState(false);
  useLayoutEffect(() => {
    if (!ready || restored) return;
    if (position && !location.hash)
      window.scrollTo({ top: position, behavior: "instant" });
    setRestored(true);
  }, [ready, position, restored]);
}

export function useNavigation() {
  const [route, setRoute] = useState(current);
  const [homeMode, setHomeMode] = useState(() =>
    arrivalMode(new URL(location.href), document.referrer),
  );
  useEffect(() => {
    const restore = history.scrollRestoration;
    history.scrollRestoration = "manual";
    function pop() {
      const next = current();
      if (next.section === "home" && !next.entryId) setHomeMode("dive");
      setRoute(next);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      history.scrollRestoration = restore;
    };
  }, []);
  const navigate = useCallback<Navigate>((section, filters) => {
    const url = sectionUrl(section, filters);
    const previous = current();
    if (
      section === "home" &&
      !previous.entryId &&
      previous.section === "home"
    ) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (section === "home") setHomeMode("dive");
    if (location.pathname + location.search + location.hash === url) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    push(url);
    setRoute(current());
  }, []);
  const openEntry = useCallback((id: string, anchor?: "replies") => {
    if (!id) return;
    const previous = current();
    if (previous.entryId === id) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const list = previous.entryId ? history.state?.list : previous.section;
    const depth = previous.entryId ? (history.state?.depth || 0) + 1 : 1;
    push(entryUrl(id, anchor), { list, depth });
    setRoute(current());
  }, []);
  const backToList = useCallback(
    (target: Section) => {
      const { list, depth } = history.state || {};
      if (list === target && depth > 0 && depth < history.length)
        history.go(-depth);
      else navigate(target);
    },
    [navigate],
  );
  const changeFilters = useCallback((patch: Partial<Filters>) => {
    const active = current();
    const filters = { ...active.filters, page: 1, ...patch };
    history.replaceState(
      { ...history.state, scroll: 0 },
      "",
      sectionUrl(active.section, filters),
    );
    setRoute({ ...active, filters: { ...defaultFilters, ...filters } });
  }, []);
  return { ...route, homeMode, navigate, openEntry, backToList, changeFilters };
}
