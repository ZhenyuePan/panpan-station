import test from "node:test";
import assert from "node:assert/strict";
import {
  arrivalMode,
  defaultFilters,
  routeFromUrl,
  sectionUrl,
  follow,
} from "../src/lib/routes.ts";
import {
  articleIntro,
  coverFor,
  entryUrl,
  lastActivity,
  replyDate,
  tagsOf,
  readSummaries,
  readingMinutes,
  summaryText,
} from "../src/lib/entries.ts";
import { conversation, readEvents } from "../src/lib/chat.ts";
import {
  draftKey,
  initialDraft,
  readDraft,
  saveLocal,
} from "../src/lib/drafts.ts";

const route = (path) => routeFromUrl(new URL(path, "https://example.org"));
test("filter URLs survive sharing, navigation and invalid input", () => {
  const filters = {
    q: "C++ & Go",
    tag: "引擎 / 00",
    year: "2025",
    page: 4,
    sort: "popular",
  };
  assert.deepEqual(route(sectionUrl("blog", filters)).filters, filters);
  assert.deepEqual(
    route("/forum?year=bad&sort=foo&page=-1").filters,
    defaultFilters,
  );
  assert.deepEqual(
    route("/blog?sort=unanswered&page=Infinity").filters,
    defaultFilters,
  );
  assert.equal(route("/projects/").section, "blog");
  assert.equal(route("/forum?sort=unanswered").filters.sort, "unanswered");
  assert.equal(route("/forum?sort=active").filters.sort, "active");
  assert.equal(route("/blog?sort=active").filters.sort, "latest");
  assert.equal(entryUrl("a#b", "replies"), "/?entry=a%23b#replies");
  assert.equal(route(entryUrl("a&b/c+你好")).entryId, "a&b/c+你好");
  assert.equal(sectionUrl("blog", defaultFilters), "/blog");
});
test("cards choose relevant covers and respect an author's local illustration", () => {
  const entry = { id: "note", tags: "", preview: "", title: "" };
  for (const [text, cover] of [
    ["从 KV Cache 开始，理解推理", "cache"],
    ["Bitcask 读写路径", "storage"],
    ["vLLM 调度器", "inference"],
    ["分布式系统，MIT 6.824", "distributed"],
    ["C++", "source"],
    ["海边散步", "/art/station-sea.svg"],
  ]) {
    assert.equal(coverFor({ ...entry, title: text }), cover);
    assert.equal(coverFor({ ...entry, tags: text }), cover);
    assert.equal(
      coverFor({ ...entry, title: text, preview: "![图](/media/sketch.png)" }),
      "/media/sketch.png",
    );
  }
  assert.equal(
    coverFor({ ...entry, preview: "文中提及 KV Cache" }),
    coverFor(entry),
  );
  assert.equal(coverFor({ ...entry, id: "station-design" }), "station");
});
test("the journal keeps the first prose paragraph separate from search snippets", () => {
  const entry = {
    preview:
      "## 标题\r\n\r\n![封面](/art/rainy.webp)\r\n\r\n**一句介绍**。\r\n\r\n## 章节标题\r\n\r\n正文",
  };
  assert.equal(articleIntro(entry), "一句介绍。");
  assert.ok(summaryText(entry).includes("正文"));
  assert.equal(
    articleIntro({ preview: "~~~go\npackage main\n~~~\n\n从这里开始。" }),
    "从这里开始。",
  );
  assert.equal(articleIntro({ preview: "", tags: "C++，存储" }), "C++ · 存储");
});
test("discussion activity falls back to the publication date for older servers", () => {
  const created = "2026-03-10T10:00:00";
  const latest = { created: "2026-03-12T23:01:00" };
  assert.equal(lastActivity({ created }), created);
  assert.equal(lastActivity({ created, recentReplies: [] }), created);
  assert.equal(
    lastActivity({ created, recentReplies: [latest, { created }] }),
    latest.created,
  );
  const today = new Date(2026, 2, 12, 23, 30);
  assert.equal(replyDate(latest.created, today), "23:01");
  assert.equal(replyDate(created, today), "03.10");
  assert.equal(replyDate("2025-12-28T10:00:00", today), "2025.12.28");
});
test("a link can still open in another tab", () => {
  for (const props of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { button: 1 },
    { defaultPrevented: true },
  ]) {
    follow({ button: 0, preventDefault: assert.fail, ...props }, assert.fail);
  }
  let clicked = 0;
  follow(
    {
      button: 0,
      preventDefault() {
        clicked++;
      },
    },
    () => clicked++,
  );
  assert.equal(clicked, 2);
});
test("summary formatting preserves technical names, tags, and grapheme pairs", () => {
  assert.deepEqual(tagsOf("C++， Go, C++, ,Python"), ["C++", "Go", "Python"]);
  assert.equal(
    summaryText({
      preview:
        "## C# 与 long-term\n\n[链接](/blog)\n- **中文**\n\n![封面](/art/test.webp)",
    }),
    "C# 与 long-term。 链接 中文",
  );
  assert.equal(summaryText({ preview: "今天🌧好了" }, 3), "今天🌧…");
  assert.equal(readingMinutes(0), 1);
  assert.equal(
    coverFor({ id: "article", preview: "![](/art/test.webp)" }),
    "/art/test.webp",
  );
  assert.ok(coverFor({ id: "__proto__", preview: "" }).startsWith("/art/"));
});
test("load more than 100 summaries and support older list responses", async (t) => {
  const controller = new AbortController();
  const urls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.signal, controller.signal);
    urls.push(url);
    if (url.includes("threads"))
      return Response.json([
        { id: "old", body: "Hello 世界", title: "", tags: "" },
        { id: "no", body: "abc", title: "", tags: "" },
      ]);
    return Response.json(
      url.includes("offset=")
        ? [
            { id: "99", preview: "old" },
            { id: "100", preview: "new" },
          ]
        : Array.from({ length: 100 }, (_, i) => ({
            id: String(i),
            preview: "ok",
          })),
    );
  });
  const list = await readSummaries("articles", controller.signal, "C++");
  assert.equal(list.length, 101);
  assert.equal(list.at(-1).id, "100");
  assert.equal(urls[1], "/api/articles?view=summary&q=C%2B%2B&offset=100");
  const threads = await readSummaries("threads", controller.signal, "hello");
  assert.equal(threads.length, 1);
  assert.equal(threads[0].characters, 7);
});
test("conversation respects the server byte budget across mixed languages", () => {
  const user = { role: "user", content: "你".repeat(3200) };
  const assistant = { role: "assistant", content: "好".repeat(3100) };
  assert.deepEqual(conversation([user, assistant, user, assistant, user]), [
    user,
    assistant,
    user,
  ]);
  assert.deepEqual(
    conversation([
      user,
      assistant,
      user,
      { role: "user", content: "retry" },
    ]).map((m) => m.role),
    ["user", "assistant", "user"],
  );
});
test("local guide handles segmented Unicode, CRLF and incomplete responses", async () => {
  async function collect(text) {
    const bytes = new TextEncoder().encode(text);
    const stream = new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    });
    const events = [];
    for await (const e of readEvents(
      new Response(stream, {
        headers: { "Content-Type": "text/event-stream" },
      }),
    ))
      events.push(e);
    return events;
  }
  const events = await collect(
    'event: mode\ndata: {}\n\nevent: answer\r\ndata: {"text":"你好"}\r\n\nevent: done\ndata: {}\n\n',
  );
  assert.deepEqual(events, [{ name: "answer", data: { text: "你好" } }]);
  await assert.rejects(collect("event: status\ndata: {}\n\n"), /中断/);
});
test("draft keys separate owners, new posts, edits and article drafts", () => {
  const store = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => store.get(key),
      setItem: (key, value) => store.set(key, value),
      removeItem: (key) => store.delete(key),
    },
  });
  try {
    const draft = initialDraft("thread");
    const key = draftKey("one", draft);
    const changed = { ...draft, title: "写了一半" };
    assert.ok(saveLocal(key, changed));
    assert.deepEqual(readDraft(key, draft), changed);
    assert.equal(readDraft(draftKey("two", draft), draft), null);
    assert.equal(readDraft(key, { ...draft, id: "published" }), null);
    assert.notEqual(draftKey("one", initialDraft("article")), key);
    assert.ok(saveLocal(key, null));
    assert.equal(readDraft(key, draft), null);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
});

test("a same-site return skips the greeting, while a direct visit keeps it", () => {
  const home = new URL("https://example.org/");
  for (const path of [
    "/blog",
    "/forum",
    "/life",
    "/about",
    "/dashboard",
    "/?entry=hello-world",
  ]) {
    assert.equal(arrivalMode(home, new URL(path, home).href), "dive");
  }
  assert.equal(arrivalMode(home, ""), "welcome");
  assert.equal(arrivalMode(home, home.href), "welcome");
  assert.equal(
    arrivalMode(home, "https://third-party.example/blog"),
    "welcome",
  );
  assert.equal(
    arrivalMode(
      new URL("/?skip_intro=true", home),
      new URL("/blog", home).href,
    ),
    "loop",
  );
});
