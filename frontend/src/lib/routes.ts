import type { MouseEvent } from "react";
import type { Section } from "@/types";

export type Filters = {
  q: string;
  tag: string;
  year: string;
  sort: "latest" | "popular" | "unanswered" | "active";
  page: number;
};

export const defaultFilters: Filters = {
  q: "",
  tag: "",
  year: "",
  sort: "latest",
  page: 1,
};
const sections: Section[] = [
  "home",
  "blog",
  "forum",
  "about",
  "life",
  "dashboard",
];

export function routeFromUrl(url: URL) {
  const path = url.pathname.replace(/^\/|\/$/g, "") as Section | "projects";
  const section: Section =
    path === "projects" ? "blog" : sections.includes(path) ? path : "home";
  const params = url.searchParams;
  const filters = { ...defaultFilters };
  if (section === "blog" || section === "forum") {
    filters.q = (params.get("q") || "").slice(0, 60);
    filters.tag = params.get("tag") || "";
    if (section === "blog") filters.year = params.get("year") || "";
    const sort = params.get("sort");
    if (
      sort === "popular" ||
      (section === "forum" && (sort === "unanswered" || sort === "active"))
    )
      filters.sort = sort;
    const page = Number(params.get("page"));
    if (Number.isSafeInteger(page) && page > 0) filters.page = page;
  }
  return { section, entryId: params.get("entry") || null, filters };
}

// A link in a Markdown article can perform a full document navigation.
// It should return to the dive just like the SPA navbar and browser Back.
export function arrivalMode(
  url: URL,
  referrer: string,
): "welcome" | "dive" | "loop" {
  if (url.searchParams.get("skip_intro") === "true") return "loop";
  if (!referrer) return "welcome";
  const previous = new URL(referrer);
  if (previous.origin === url.origin) {
    const { section, entryId } = routeFromUrl(previous);
    if (entryId || section !== "home") return "dive";
  }
  return "welcome";
}

export function sectionUrl(section: Section, filters: Partial<Filters> = {}) {
  if (section === "home") return "/";
  const params = new URLSearchParams();
  for (const key of Object.keys(defaultFilters) as (keyof Filters)[]) {
    const value = filters[key];
    if (value && value !== defaultFilters[key]) params.set(key, String(value));
  }
  return "/" + section + (params.size ? "?" + params : "");
}

// SPA navigation for ordinary clicks; keep open-in-new-tab and copy-link native.
export function follow(e: MouseEvent<HTMLAnchorElement>, go: () => void) {
  if (
    e.defaultPrevented ||
    e.button !== 0 ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey
  )
    return;
  e.preventDefault();
  go();
}

export type Navigate = (section: Section, filters?: Partial<Filters>) => void;
