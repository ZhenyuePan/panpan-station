import type { Draft, Entry } from "@/types";

export function draftKey(owner: string, draft: Pick<Draft, "kind" | "id">) {
  return [
    "panpan-draft",
    encodeURIComponent(owner),
    draft.kind,
    draft.id || "new",
  ].join(":");
}

export function initialDraft(kind: Draft["kind"], existing?: Entry): Draft {
  if (existing) {
    const { id, title, body, tags, status } = existing;
    return { id, kind, title, body, tags, status };
  }
  return {
    kind,
    title: "",
    body: "",
    tags: kind === "thread" ? "闲聊" : "",
    status: "draft",
  };
}

export function readDraft(key: string, source: Draft): Draft | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (
      !saved ||
      saved.kind !== source.kind ||
      saved.id !== source.id ||
      !["title", "body", "tags"].every((f) => typeof saved[f] === "string")
    )
      return null;
    return {
      ...source,
      title: saved.title,
      body: saved.body,
      tags: saved.tags,
    };
  } catch {
    return null;
  }
}

export function saveLocal(key: string, draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(key, JSON.stringify(draft));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
