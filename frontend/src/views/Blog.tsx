import { useState } from "react";
import {
  CalendarDays,
  Hash,
  PencilLine,
  SlidersHorizontal,
} from "lucide-react";
import ArticleCard from "@/components/ArticleCard";
import AuthorCard from "@/components/AuthorCard";
import Masthead from "@/components/Masthead";
import {
  FilterSummary,
  ListingState,
  ListingTools,
  Pagination,
  useListing,
  type ListingProps,
} from "@/components/Listing";
import type { Navigate } from "@/lib/routes";
import type { User } from "@/types";

export default function Blog(
  props: ListingProps & { onNavigate: Navigate; user: User | null },
) {
  const { catalog, filters, onFilter, onOpen, onCompose, onNavigate, user } =
    props;
  const [expanded, setExpanded] = useState(false);
  const list = useListing(props, "articles");
  const searching = !!filters.q.trim();
  function filter(patch: Parameters<typeof onFilter>[0]) {
    onFilter(patch);
    setExpanded(false);
    if (
      (document.getElementById("list-start")?.getBoundingClientRect().top ||
        0) < 64
    )
      document.getElementById("list-start")?.scrollIntoView({ block: "start" });
  }
  return (
    <main className="publication journal">
      <Masthead page="blog">
        {user?.role === "admin" && (
          <button onClick={onCompose} className="mast-action">
            <PencilLine size={17} />
            写文章
          </button>
        )}
      </Masthead>
      <div className="station-wrap listing-grid">
        <aside className="listing-rail">
          <AuthorCard onNavigate={onNavigate} />
          <div
            className="filter-panels"
            id="archive-filters"
            data-expanded={expanded}
          >
            <section className="side-panel surface">
              <h2>
                <Hash />
                标签目录
              </h2>
              <div className="tag-cloud" role="group" aria-label="按标签筛选">
                <button
                  aria-pressed={!filters.tag}
                  onClick={() => filter({ tag: "" })}
                >
                  全部 <span>{catalog.items.length}</span>
                </button>
                {list.tags.map(([tag, count]) => (
                  <button
                    key={tag}
                    aria-pressed={filters.tag === tag}
                    onClick={() =>
                      filter({ tag: filters.tag === tag ? "" : tag })
                    }
                  >
                    {tag}
                    <span>{count}</span>
                  </button>
                ))}
              </div>
            </section>
            {!!list.years.length && (
              <section className="side-panel surface">
                <h2>
                  <CalendarDays />
                  时间归档
                </h2>
                <div
                  className="rail-options"
                  role="group"
                  aria-label="按年份筛选"
                >
                  {list.years.map(([year, count]) => (
                    <button
                      key={year}
                      aria-pressed={filters.year === year}
                      onClick={() =>
                        filter({ year: filters.year === year ? "" : year })
                      }
                    >
                      {year} 年<span>{count} 篇</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </aside>
        <section className="listing-feed" aria-label="文章列表">
          <div className="journal-list">
            <div className="surface list-toolbar">
              <ListingTools
                kind="articles"
                filters={filters}
                onFilter={onFilter}
              >
                <button
                  className="filter-toggle"
                  aria-controls="archive-filters"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  <SlidersHorizontal size={16} />
                  {expanded ? "收起" : "筛选"}
                </button>
              </ListingTools>
              <FilterSummary
                list={list}
                filters={filters}
                onFilter={onFilter}
              />
            </div>
            <ListingState {...list} empty={!list.total} />
            {!list.loading &&
              list.items.map((entry, i) => (
                <ArticleCard
                  key={entry.id}
                  entry={entry}
                  original={
                    searching
                      ? (catalog.items.find((item) => item.id === entry.id) ??
                        entry)
                      : undefined
                  }
                  onOpen={onOpen}
                  onTag={(tag) => filter({ tag })}
                  tag={filters.tag}
                  priority={i === 0}
                />
              ))}
          </div>
          <Pagination page={list.page} pages={list.pages} onFilter={onFilter} />
        </section>
      </div>
    </main>
  );
}
