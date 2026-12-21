import { useMemo, type ReactNode } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Search,
  SearchX,
  WifiOff,
  X,
} from "lucide-react";
import { useSearch, type useCatalog } from "@/hooks/useCatalog";
import { useRestoreScroll } from "@/hooks/useNavigation";
import { lastActivity, tagsOf, type Collection } from "@/lib/entries";
import { defaultFilters, type Filters } from "@/lib/routes";
import type { Summary } from "@/types";

export type ListingProps = {
  catalog: ReturnType<typeof useCatalog>;
  filters: Filters;
  onFilter: (patch: Partial<Filters>) => void;
  onOpen: (id: string, anchor?: "replies") => void;
  onCompose: () => void;
};

export function useListing(
  { catalog, filters }: ListingProps,
  collection: Collection,
) {
  const search = useSearch(filters.q, collection);
  const searching = !!filters.q.trim();
  const { items, loading, error } = searching ? search : catalog;
  const { tag, year, sort } = filters;
  const filtered = useMemo(() => {
    const result = items.filter(
      (e) =>
        (!tag || tagsOf(e.tags).includes(tag)) &&
        (!year || String(new Date(e.created).getFullYear()) === year) &&
        (sort !== "unanswered" || e.replyCount === 0),
    );
    if (sort === "popular") {
      const score = (e: Summary) =>
        collection === "threads" ? e.replyCount + e.likes : e.likes;
      result.sort((a, b) => score(b) - score(a) || b.replyCount - a.replyCount);
    } else if (sort === "active") {
      result.sort(
        (a, b) => Date.parse(lastActivity(b)) - Date.parse(lastActivity(a)),
      );
    }
    return result;
  }, [items, tag, year, sort, collection]);

  const stats = useMemo(() => {
    const counts = new Map<string, number>();
    const dates = new Map<string, number>();
    let replies = 0;
    for (const entry of catalog.items) {
      replies += entry.replyCount;
      for (const t of tagsOf(entry.tags))
        counts.set(t, (counts.get(t) || 0) + 1);
      const y = String(new Date(entry.created).getFullYear());
      dates.set(y, (dates.get(y) || 0) + 1);
    }
    return {
      tags: [...counts].sort((a, b) => b[1] - a[1]),
      years: [...dates].sort((a, b) => b[0].localeCompare(a[0])),
      replies,
    };
  }, [catalog.items]);

  const size = collection === "articles" ? 8 : 15;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.min(pages, filters.page);
  useRestoreScroll(!loading && !catalog.loading);
  return {
    items: filtered.slice((page - 1) * size, page * size),
    total: filtered.length,
    pages,
    page,
    loading,
    error,
    retry: searching ? search.retry : catalog.refresh,
    ...stats,
    narrowed: !!(searching || tag || year || sort === "unanswered"),
  };
}

export function ListingTools({
  kind,
  filters,
  onFilter,
  children,
}: { kind: Collection; children?: ReactNode } & Pick<
  ListingProps,
  "filters" | "onFilter"
>) {
  const blog = kind === "articles";
  const sorts: [Filters["sort"], string][] = blog
    ? [
        ["latest", "最新发布"],
        ["popular", "最多喜欢"],
      ]
    : [
        ["latest", "最新"],
        ["active", "活跃"],
        ["popular", "热门"],
        ["unanswered", "待回复"],
      ];
  return (
    <div className="list-tools" id="list-start" tabIndex={-1}>
      <div className="sort-options" role="group" aria-label="排序方式">
        {sorts.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={filters.sort === id}
            onClick={() => onFilter({ sort: id })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="list-search">
        <div className="inline-search">
          <Search size={17} />
          <input
            maxLength={60}
            aria-label={blog ? "搜索文章" : "搜索帖子"}
            placeholder={blog ? "搜文章、标签或正文" : "在社区中搜索"}
            value={filters.q}
            onChange={(e) => onFilter({ q: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !e.nativeEvent.isComposing)
                onFilter({ q: "" });
            }}
          />
          {filters.q && (
            <button aria-label="清空搜索" onClick={() => onFilter({ q: "" })}>
              <X size={16} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export function FilterSummary({
  filters,
  onFilter,
  list,
}: { list: ReturnType<typeof useListing> } & Pick<
  ListingProps,
  "filters" | "onFilter"
>) {
  if (!list.narrowed) return null;
  return (
    <div className="active-filters" role="status">
      <span>
        {list.loading
          ? "正在搜索…"
          : list.error
            ? "搜索失败"
            : list.total + " 条结果"}
      </span>
      {filters.tag && (
        <button onClick={() => onFilter({ tag: "" })}>
          # {filters.tag}
          <X size={14} />
        </button>
      )}
      {filters.year && (
        <button onClick={() => onFilter({ year: "" })}>
          {filters.year} 年<X size={14} />
        </button>
      )}
      <button onClick={() => onFilter(defaultFilters)}>清空筛选</button>
    </div>
  );
}

export function ListingState({
  loading,
  error,
  retry,
  empty,
  narrowed,
  forum = false,
  children,
}: {
  loading: boolean;
  error: string;
  retry: () => void;
  empty: boolean;
  narrowed?: boolean;
  forum?: boolean;
  children?: ReactNode;
}) {
  if (loading)
    return (
      <div className="list-loading" role="status">
        <span className="sr-only">正在加载{forum ? "讨论" : "文章"}</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="surface">
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
    );
  if (!error && !empty) return null;
  return (
    <div className="list-empty surface" role="status">
      {error ? <WifiOff /> : narrowed ? <SearchX /> : <BookOpen />}
      <h2>
        {error
          ? "暂时无法加载内容"
          : narrowed
            ? "没有匹配的结果"
            : forum
              ? "来发起第一个讨论吧"
              : "第一篇手记正在准备中"}
      </h2>
      {error ? (
        <button className="station-button" onClick={retry}>
          重新加载
        </button>
      ) : narrowed ? (
        <p>换个关键词，或清空上面的筛选条件再试试。</p>
      ) : (
        children
      )}
    </div>
  );
}

export function Pagination({
  page,
  pages,
  onFilter,
}: {
  page: number;
  pages: number;
  onFilter: ListingProps["onFilter"];
}) {
  if (pages < 2) return null;
  const go = (page: number) => {
    onFilter({ page });
    const top = document.getElementById("list-start");
    top?.focus({ preventScroll: true });
    top?.scrollIntoView({ behavior: "instant" });
  };
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from(
    { length: Math.min(pages, 5) },
    (_, i) => first + i,
  );
  return (
    <nav aria-label="分页" className="pagination">
      <button
        disabled={page === 1}
        aria-label="上一页"
        onClick={() => go(page - 1)}
      >
        <ChevronLeft size={18} />
      </button>
      {numbers.map((p) => (
        <button
          key={p}
          aria-current={page === p ? "page" : undefined}
          onClick={() => go(p)}
        >
          {p}
        </button>
      ))}
      <button
        disabled={page === pages}
        aria-label="下一页"
        onClick={() => go(page + 1)}
      >
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}
