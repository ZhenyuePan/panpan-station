import { useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Clock,
  Heart,
  MessageCircle,
  Pencil,
  Search,
  SearchX,
  Tag,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, excerpt } from "@/lib/utils";
import type { Entry, Section, User } from "@/types";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

const readingMinutes = (body: string) =>
  Math.max(1, Math.round(body.replace(/\s+/g, "").length / 400));

export default function Blog({
  entries,
  loading,
  loadError,
  query,
  onQuery,
  tag,
  onTag,
  onOpen,
  onRetry,
  onCompose,
  onNavigate,
  user,
}: {
  entries: Entry[];
  loading: boolean;
  loadError: string;
  query: string;
  onQuery: (v: string) => void;
  tag: string;
  onTag: (v: string) => void;
  onOpen: (id: string) => void;
  onRetry: () => void;
  onCompose: () => void;
  onNavigate: (s: Section) => void;
  user: User | null;
}) {
  const [sort, setSort] = useState<"latest" | "popular">("latest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [year, setYear] = useState("");

  const { tagList, yearList, totalLikes } = useMemo(() => {
    const tagCounts = new Map<string, number>();
    const yearCounts = new Map<string, number>();
    let likes = 0;
    for (const e of entries) {
      likes += e.likes;
      const y = String(new Date(e.created).getFullYear());
      if (y && y !== "NaN") yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
      for (const t of e.tags.split(",").filter(Boolean)) {
        tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
      }
    }
    return {
      tagList: [...tagCounts.entries()].sort((a, b) => b[1] - a[1]),
      yearList: [...yearCounts.entries()].sort((a, b) =>
        b[0].localeCompare(a[0]),
      ),
      totalLikes: likes,
    };
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries.filter((e) => {
      if (tag && !e.tags.split(",").includes(tag)) return false;
      if (year && String(new Date(e.created).getFullYear()) !== year)
        return false;
      if (
        q &&
        !(e.title + " " + e.tags + " " + e.body).toLowerCase().includes(q)
      )
        return false;
      return true;
    });
    if (sort === "popular") {
      return [...list].sort(
        (a, b) => b.likes - a.likes || b.replyCount - a.replyCount,
      );
    }
    return list;
  }, [entries, query, tag, year, sort]);

  const hasFilter = !!(query || tag || year);
  const clearAll = () => {
    onQuery("");
    onTag("");
    setYear("");
  };

  return (
    <div className="publication blog min-h-screen pb-20 pt-16 text-ink">
      {/* Clean editorial header strip */}
      <header className="publication-header">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-10">
          <div>
            <p className="p3r-display text-[10px] text-electric">
              01 / The Library
            </p>
            <div className="mt-2 flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                技术手记
              </h1>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-electric">
                {entries.length} 篇
              </span>
            </div>
            <p className="mt-1.5 text-sm text-gray-500">
              技术笔记、源码阅读记录与生活随笔。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex w-full items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/70 px-3 py-2 transition-all focus-within:border-[#0052d9] focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/10 sm:w-64 md:w-72">
              <Search className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                placeholder="搜索文章标题、标签或正文…"
                aria-label="搜索文章"
                className="w-full bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQuery("")}
                  aria-label="清空搜索"
                  className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>
            {user?.role === "admin" && (
              <Button
                onClick={onCompose}
                className="rounded-lg bg-electric px-4 text-white hover:bg-[#003cab]"
              >
                <Pencil className="h-4 w-4" />
                写文章
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main 2-column blog body */}
      <button
        className="ml-4 mt-4 min-h-11 border-b border-electric text-sm font-semibold text-electric lg:hidden"
        aria-expanded={filtersOpen}
        aria-controls="archive-filters"
        onClick={() => setFiltersOpen(!filtersOpen)}
      >
        {filtersOpen ? "收起筛选 −" : "标签与年份筛选 +"}
      </button>
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <main aria-live="polite">
          {/* Toolbar: active filter indicator + sort switch */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span>
                {hasFilter
                  ? `筛选到 ${filtered.length} 篇文章`
                  : `共 ${entries.length} 篇文章`}
              </span>
              {tag && (
                <button
                  type="button"
                  onClick={() => onTag("")}
                  className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 font-medium text-electric hover:bg-blue-100"
                >
                  #{tag}
                  <X className="h-3 w-3" />
                </button>
              )}
              {year && (
                <button
                  type="button"
                  onClick={() => setYear("")}
                  className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 font-medium text-electric hover:bg-blue-100"
                >
                  {year} 年
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div
              className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-xs"
              role="group"
              aria-label="排序方式"
            >
              {(
                [
                  ["latest", "最新发布"],
                  ["popular", "最多点赞"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSort(id)}
                  className={cn(
                    "rounded-md px-3 py-1 font-medium transition-colors",
                    sort === id
                      ? "bg-electric text-white"
                      : "text-gray-600 hover:text-gray-900",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loadError ? (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
              <p className="mb-4 text-sm text-crimson">
                暂时无法加载内容，请稍后重试。
              </p>
              <Button variant="outline" onClick={onRetry}>
                重新连接
              </Button>
            </div>
          ) : loading ? (
            <div
              className="overflow-hidden rounded-xl border border-gray-200 bg-white divide-y divide-gray-100"
              aria-label="正在整理书架…"
            >
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-3 p-6">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white px-6 py-16 text-center">
              <SearchX className="h-9 w-9 text-gray-300" />
              <p className="text-sm text-gray-500">
                没有找到符合条件的文章，试试换个关键词或清空筛选。
              </p>
              {hasFilter && (
                <Button variant="outline" size="sm" onClick={clearAll}>
                  清空筛选
                </Button>
              )}
            </div>
          ) : (
            <div className="publication-list divide-y divide-gray-100">
              {filtered.map((entry) => {
                const tags = entry.tags.split(",").filter(Boolean).slice(0, 3);
                const author = entry.author || "潘潘";
                return (
                  <article
                    key={entry.id}
                    className="group relative transition-colors hover:bg-blue-50/30"
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpen(entry.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onOpen(entry.id);
                        }
                      }}
                      className="journal-row cursor-pointer focus-visible:bg-blue-50/40"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-400">
                        <time dateTime={entry.created}>
                          {formatDate(entry.created)}
                        </time>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {readingMinutes(entry.body)} 分钟阅读
                        </span>
                        {tags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {tags.map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onTag(tag === t ? "" : t);
                                }}
                                className={cn(
                                  "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
                                  tag === t
                                    ? "bg-electric text-white"
                                    : "bg-blue-50 text-electric hover:bg-blue-100",
                                )}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <h2 className="mt-2.5 text-lg font-bold leading-snug text-gray-900 transition-colors group-hover:text-electric sm:text-xl">
                        {entry.title}
                      </h2>

                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-600">
                        {excerpt(entry.body, 150)}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-4 text-xs text-gray-500">
                        <div className="flex items-center gap-4">
                          <span className="font-medium text-gray-700">
                            {author}
                          </span>
                          <span className="inline-flex items-center gap-1 text-gray-400">
                            <Heart className="h-3.5 w-3.5" />
                            {entry.likes}
                          </span>
                          <span className="inline-flex items-center gap-1 text-gray-400">
                            <MessageCircle className="h-3.5 w-3.5" />
                            {entry.replyCount}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 font-medium text-electric opacity-75 transition-all group-hover:translate-x-0.5 group-hover:opacity-100">
                          阅读全文
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>

        {/* Right sticky sidebar */}
        <aside
          id="archive-filters"
          className={cn(
            "order-first min-w-0 space-y-5 lg:sticky lg:top-24 lg:order-last lg:block lg:self-start",
            !filtersOpen && "hidden",
          )}
        >
          {/* Author mini card */}
          <section className="side-section hidden lg:block">
            <div className="flex items-center gap-3">
              <img
                src="/panpan-avatar.jpg"
                alt="潘潘"
                width={48}
                height={48}
                className="h-12 w-12 rounded-full border border-gray-200 object-cover"
              />
              <div>
                <h2 className="text-sm font-bold text-gray-900">潘潘</h2>
                <p className="text-xs text-gray-500">AI Infra · 源码阅读</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-gray-600">
              把读过的源码、踩过的坑和有趣的想法记下来，慢慢堆成一座数字书架。
            </p>
            <dl className="mt-4 grid grid-cols-3 divide-x divide-gray-100 rounded-lg bg-gray-50 py-2.5 text-center">
              <div>
                <dd className="text-sm font-bold text-gray-900">
                  {entries.length}
                </dd>
                <dt className="text-[11px] text-gray-400">文章</dt>
              </div>
              <div>
                <dd className="text-sm font-bold text-gray-900">
                  {tagList.length}
                </dd>
                <dt className="text-[11px] text-gray-400">标签</dt>
              </div>
              <div>
                <dd className="text-sm font-bold text-gray-900">
                  {totalLikes}
                </dd>
                <dt className="text-[11px] text-gray-400">获赞</dt>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => onNavigate("about")}
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-electric hover:underline"
            >
              了解更多关于我
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </section>

          {/* Tag cloud */}
          <section className="side-section">
            <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <Tag className="h-3.5 w-3.5 text-electric" />
              标签目录
            </h2>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="按标签筛选"
            >
              <button
                type="button"
                onClick={() => onTag("")}
                aria-pressed={!tag}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  !tag
                    ? "bg-electric text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-electric",
                )}
              >
                全部 {entries.length}
              </button>
              {tagList.map(([t, count]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTag(tag === t ? "" : t)}
                  aria-pressed={tag === t}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    tag === t
                      ? "bg-electric text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-electric",
                  )}
                >
                  {t}
                  <span className="ml-1 opacity-65">{count}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Year archive */}
          {yearList.length > 0 && (
            <section className="side-section">
              <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <Calendar className="h-3.5 w-3.5 text-electric" />
                时间归档
              </h2>
              <ul className="space-y-1">
                {yearList.map(([y, count]) => (
                  <li key={y}>
                    <button
                      type="button"
                      onClick={() => setYear(year === y ? "" : y)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                        year === y
                          ? "bg-blue-50 text-electric"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                      )}
                    >
                      <span>{y} 年</span>
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
                        {count} 篇
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
