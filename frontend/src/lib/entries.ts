import { api, type Entry, type Summary } from "../types.ts";
import { excerpt } from "./utils.ts";

export const entryUrl = (id: string, anchor?: "replies") =>
  "/?entry=" + encodeURIComponent(id) + (anchor ? "#" + anchor : "");

export function tagsOf(tags: string) {
  return [
    ...new Set(
      tags
        .split(/[,，]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}

export const readingMinutes = (characters: number) =>
  Math.max(1, Math.round(characters / 400));

export const formatDate = (value: string) =>
  new Date(value)
    .toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
    .replaceAll("/", ".");

export const lastActivity = (entry: Summary) =>
  entry.recentReplies?.[0]?.created || entry.created;

export function replyDate(value: string, today = new Date()) {
  const date = new Date(value);
  if (date.toDateString() === today.toDateString())
    return date.toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  const stamp = formatDate(value);
  return date.getFullYear() === today.getFullYear() ? stamp.slice(5) : stamp;
}

// Only title and tags inform the illustration. A match deep inside the body
// should not change the topic while searching.
export function coverFor(entry: Summary) {
  const own = entry.preview.match(
    /!\[[^\]]*\]\((\/(?:art|media)\/[\w./-]+\.(?:png|webp|jpe?g))\)/i,
  );
  if (own) return own[1];
  if (entry.id === "hello-world") return "/art/project-4.webp";
  if (entry.id === "station-design") return "station";
  const topic = [entry.title, entry.tags].join(" ");
  if (/\bkv[\s_-]*cache\b|键值缓存/i.test(topic)) return "cache";
  if (
    /存储|文件系统|数据库|缓存|\b(storage|rocksdb|bitcask|redis|3fs|mooncake|cachelib)\b/i.test(
      topic,
    )
  )
    return "storage";
  if (/推理|大模型|\b(vllm|sglang|llm|ai infra|inference)\b/i.test(topic))
    return "inference";
  if (/分布式|\b(mapreduce|raft|paxos|distributed)\b/i.test(topic))
    return "distributed";
  if (
    /源码|系统设计|编程|代码|开发|并发|线程|性能优化|c\+\+|\b(go|golang|rust|python|typescript|react|linux|web|webserver)\b/i.test(
      topic,
    )
  )
    return "source";
  if (/海边|海岛|帆船|航海/.test(topic)) return "/art/station-sea.svg";
  const art = [
    "project-4",
    "project-3",
    "rainy",
    "project-6",
    "project-2",
    "linboli",
    "project-5",
  ];
  let hash = 0;
  for (const char of entry.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return "/art/" + art[hash % art.length] + ".webp";
}

export function summaryText(entry: Summary, length = 140) {
  return excerpt(entry.preview, length) || tagsOf(entry.tags).join(" · ");
}

// The opening paragraph doubles as the author's standfirst. Search results
// use summaryText instead, so a match further down is still visible.
export function articleIntro(entry: Summary) {
  let fence = "";
  const lines: string[] = [];
  for (const raw of entry.preview.split("\n")) {
    const line = raw.trim();
    if (fence) {
      if (line.startsWith(fence)) fence = "";
      continue;
    }
    if (line.startsWith("```") || line.startsWith("~~~")) {
      if (lines.length) break;
      fence = line.slice(0, 3);
      continue;
    }
    if (!line || /^#{1,6}\s/.test(line)) {
      if (lines.length) break;
      continue;
    }
    if (!/^!\[[^\]]*\]\([^)]+\)$/.test(line)) lines.push(line);
  }
  return excerpt(lines.join(" "), 130) || summaryText(entry);
}

export type Collection = "articles" | "threads";
export async function readSummaries(
  collection: Collection,
  signal: AbortSignal,
  query = "",
) {
  const params = new URLSearchParams({ view: "summary" });
  if (query) params.set("q", query);
  const results = new Map<string, Summary>();
  for (let offset = 0; ; offset += 100) {
    if (offset) params.set("offset", String(offset));
    const page = await api<(Entry | Summary)[]>(
      "/" + collection + "?" + params,
      { signal },
    );
    const size = results.size;
    for (const item of page) {
      // A rolling deployment may briefly serve the original full entries.
      if (
        query &&
        !("preview" in item) &&
        ![item.title, item.body, item.tags].some((value) =>
          value.toLowerCase().includes(query.toLowerCase()),
        )
      )
        continue;
      const summary =
        "preview" in item
          ? item
          : {
              ...item,
              preview: item.body,
              characters: item.body.replace(/\s/g, "").length,
            };
      results.set(item.id, summary);
    }
    if (page.length < 100 || results.size === size)
      return [...results.values()];
  }
}
