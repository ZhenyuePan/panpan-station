import { useMemo, useState } from "react";
import {
  ArrowRight,
  Flame,
  Hash,
  Heart,
  MessageCircle,
  MessageSquarePlus,
  Search,
  SearchX,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import UserAvatar from "@/components/UserAvatar";
import { cn, excerpt } from "@/lib/utils";
import type { Entry } from "@/types";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

export default function Forum({
  threads,
  loading,
  loadError,
  query,
  onQuery,
  tag,
  onTag,
  onOpen,
  onRetry,
  onCompose,
}: {
  threads: Entry[];
  loading: boolean;
  loadError: string;
  query: string;
  onQuery: (v: string) => void;
  tag: string;
  onTag: (v: string) => void;
  onOpen: (id: string) => void;
  onRetry: () => void;
  onCompose: () => void;
}) {
  const [sort, setSort] = useState<"latest" | "hot">("latest");

  const { nodes, totalReplies } = useMemo(() => {
    const counts = new Map<string, number>();
    let replies = 0;
    for (const e of threads) {
      replies += e.replyCount;
      for (const t of e.tags.split(",").filter(Boolean)) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return {
      nodes: [...counts.entries()].sort((a, b) => b[1] - a[1]),
      totalReplies: replies,
    };
  }, [threads]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = threads.filter(
      (e) =>
        (!tag || e.tags.split(",").includes(tag)) &&
        (!q ||
          (e.title + " " + e.tags + " " + e.body).toLowerCase().includes(q)),
    );
    if (sort === "hot") {
      return [...list].sort(
        (a, b) => b.replyCount + b.likes - (a.replyCount + a.likes),
      );
    }
    return list;
  }, [threads, query, tag, sort]);

  return (
    <div className="min-h-screen bg-[#f7f9fc] pb-20 pt-16 text-ink">
      {/* Clean GitHub Discussions / V2EX style header strip */}
      <header className="border-b border-gray-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-10">
          <div>
            <p className="p3r-display text-[10px] text-[#0052d9]">
              The Community
            </p>
            <div className="mt-2 flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                社区
              </h1>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#0052d9]">
                {threads.length} 个话题
              </span>
            </div>
            <p className="mt-1.5 text-sm text-gray-500">
              聊技术、分享发现，或者只是来打个招呼。
            </p>
          </div>

          <Button
            onClick={onCompose}
            className="w-fit rounded-lg bg-[#0052d9] px-5 text-white shadow-sm hover:bg-[#003cab]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            发起讨论
          </Button>
        </div>
      </header>

      {/* Main 2-column discussion board */}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <main aria-live="polite">
          <div className="overflow-hidden rounded-xl border border-gray-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            {/* Board toolbar: node tabs + search + sort */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/70 px-4 py-3">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="按板块筛选"
              >
                <button
                  type="button"
                  onClick={() => onTag("")}
                  aria-pressed={!tag}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    !tag
                      ? "bg-[#0052d9] text-white shadow-sm"
                      : "text-gray-600 hover:bg-white hover:text-gray-900",
                  )}
                >
                  全部
                  <span className="ml-1 opacity-70">{threads.length}</span>
                </button>
                {nodes.map(([node, count]) => (
                  <button
                    key={node}
                    type="button"
                    onClick={() => onTag(tag === node ? "" : node)}
                    aria-pressed={tag === node}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                      tag === node
                        ? "bg-[#0052d9] text-white shadow-sm"
                        : "text-gray-600 hover:bg-white hover:text-gray-900",
                    )}
                  >
                    {node}
                    <span className="ml-1 opacity-70">{count}</span>
                  </button>
                ))}
              </div>

              <div className="flex w-full items-center gap-2 sm:w-auto">
                <label className="flex flex-1 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 focus-within:border-[#0052d9] sm:w-48">
                  <Search className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <input
                    value={query}
                    onChange={(e) => onQuery(e.target.value)}
                    placeholder="搜索帖子…"
                    aria-label="搜索帖子"
                    className="w-full bg-transparent text-xs text-gray-800 outline-none placeholder:text-gray-400"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => onQuery("")}
                      aria-label="清空搜索"
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </label>
                <div className="inline-flex shrink-0 rounded-lg border border-gray-200 bg-white p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSort("latest")}
                    className={cn(
                      "rounded-md px-2.5 py-1 font-medium transition-colors",
                      sort === "latest"
                        ? "bg-blue-50 text-[#0052d9]"
                        : "text-gray-500 hover:text-gray-800",
                    )}
                  >
                    最新
                  </button>
                  <button
                    type="button"
                    onClick={() => setSort("hot")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors",
                      sort === "hot"
                        ? "bg-blue-50 text-[#0052d9]"
                        : "text-gray-500 hover:text-gray-800",
                    )}
                  >
                    <Flame className="h-3 w-3" />
                    热门
                  </button>
                </div>
              </div>
            </div>

            {/* Thread list */}
            {loadError ? (
              <div className="p-10 text-center">
                <p className="mb-4 text-sm text-crimson">{loadError}</p>
                <Button variant="outline" onClick={onRetry}>
                  重新连接
                </Button>
              </div>
            ) : loading ? (
              <div
                className="divide-y divide-gray-100"
                aria-label="正在打开社区…"
              >
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-3 w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                <SearchX className="h-9 w-9 text-gray-300" />
                <p className="text-sm text-gray-500">
                  {query || tag
                    ? "没有找到匹配的讨论，试试换个关键词。"
                    : "这里还很安静，来发起第一个讨论吧！"}
                </p>
                {query || tag ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onQuery("");
                      onTag("");
                    }}
                  >
                    清空筛选
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={onCompose}
                    className="bg-[#0052d9] text-white hover:bg-[#003cab]"
                  >
                    发起讨论
                  </Button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filtered.map((thread) => {
                  const author = thread.author || "潘潘";
                  const tags = thread.tags
                    .split(",")
                    .filter(Boolean)
                    .slice(0, 2);
                  return (
                    <article
                      key={thread.id}
                      className="group transition-colors hover:bg-blue-50/35"
                    >
                      <button
                        type="button"
                        onClick={() => onOpen(thread.id)}
                        className="flex w-full items-start gap-3.5 px-5 py-4 text-left sm:gap-4"
                      >
                        <UserAvatar
                          name={author}
                          avatar={thread.authorAvatar}
                          size="md"
                          className="mt-0.5"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-[15px] font-semibold leading-snug text-gray-900 transition-colors group-hover:text-[#0052d9] sm:text-base">
                              {thread.title}
                            </h2>
                            {tags.map((t) => (
                              <span
                                key={t}
                                className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#0052d9]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                          <p className="mt-1 line-clamp-1 text-sm text-gray-500">
                            {excerpt(thread.body, 110)}
                          </p>
                          <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                            <span className="font-medium text-gray-600">
                              {author}
                            </span>
                            <span>·</span>
                            <span>发布于 {formatDate(thread.created)}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5 self-center">
                          <span
                            className="hidden items-center gap-1 text-xs text-gray-400 sm:inline-flex"
                            aria-label={`${thread.likes} 次点赞`}
                          >
                            <Heart className="h-3.5 w-3.5" />
                            {thread.likes}
                          </span>
                          <span
                            className={cn(
                              "inline-flex min-w-[44px] items-center justify-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                              thread.replyCount > 0
                                ? "bg-blue-50 text-[#0052d9]"
                                : "bg-gray-100 text-gray-500",
                            )}
                            aria-label={`${thread.replyCount} 条回复`}
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            {thread.replyCount}
                          </span>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Welcoming prompt bar at bottom of board */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-5 py-3.5 text-xs text-gray-500">
              <span>有想聊的技术问题、源码心得，或者只是来打个招呼？</span>
              <button
                type="button"
                onClick={onCompose}
                className="inline-flex items-center gap-1 font-medium text-[#0052d9] hover:underline"
              >
                发起新讨论
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </main>

        {/* Right sticky sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {/* Welcome + stats + CTA */}
          <section className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
              <Sparkles className="h-4 w-4 text-[#0052d9]" />
              欢迎来到小站社区
            </h2>
            <p className="mt-2 text-xs leading-5 text-gray-600">
              这里是交流技术笔记、分享开源发现和日常闲聊的地方。
            </p>
            <dl className="mt-4 grid grid-cols-2 divide-x divide-gray-100 rounded-lg bg-gray-50 py-2.5 text-center">
              <div>
                <dd className="text-sm font-bold text-gray-900">
                  {threads.length}
                </dd>
                <dt className="text-[11px] text-gray-400">全部话题</dt>
              </div>
              <div>
                <dd className="text-sm font-bold text-gray-900">
                  {totalReplies}
                </dd>
                <dt className="text-[11px] text-gray-400">累计回复</dt>
              </div>
            </dl>
            <Button
              onClick={onCompose}
              className="mt-4 w-full rounded-lg bg-[#0052d9] text-white hover:bg-[#003cab]"
            >
              <MessageSquarePlus className="h-4 w-4" />
              发起新讨论
            </Button>
          </section>

          {/* Nodes / Categories */}
          <section className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <Hash className="h-3.5 w-3.5 text-[#0052d9]" />
              话题板块
            </h2>
            <ul className="space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => onTag("")}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                    !tag
                      ? "bg-blue-50 text-[#0052d9]"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                  )}
                >
                  <span>全部话题</span>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
                    {threads.length}
                  </span>
                </button>
              </li>
              {nodes.map(([node, count]) => (
                <li key={node}>
                  <button
                    type="button"
                    onClick={() => onTag(tag === node ? "" : node)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                      tag === node
                        ? "bg-blue-50 text-[#0052d9]"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                    )}
                  >
                    <span># {node}</span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
                      {count}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Guidelines */}
          <section className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
              发帖小贴士
            </h2>
            <ul className="space-y-2 text-xs leading-5 text-gray-600">
              <li className="flex gap-2">
                <span className="text-[#0052d9]">•</span>
                <span>友善理性交流，欢迎新人来打招呼。</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#0052d9]">•</span>
                <span>帖子和回复均支持 Markdown 与代码高亮。</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#0052d9]">•</span>
                <span>
                  为维护交流环境，帖子与回复发布前会经过 AI 安全审核。
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#0052d9]">•</span>
                <span>右上角注册/登录后即可发帖、回复和点赞。</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
