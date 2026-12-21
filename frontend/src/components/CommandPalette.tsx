import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CornerDownLeft,
  MessageCircle,
  Search,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { navItems } from "./Navbar";
import { useSearch } from "@/hooks/useCatalog";
import { summaryText } from "@/lib/entries";
import type { Section, Summary } from "@/types";

type Item = {
  key: string;
  title: string;
  hint: string;
  kind: "nav" | Summary["kind"];
  run: () => void;
};
type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: Summary[];
  threads: Summary[];
  onOpen: (id: string) => void;
  onNavigate: (s: Section) => void;
};

function Highlight({ text, query }: { text: string; query: string }) {
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + query.length)}</mark>
      {text.slice(index + query.length)}
    </>
  );
}

export default function CommandPalette({
  open,
  onOpenChange,
  entries,
  threads,
  onOpen,
  onNavigate,
}: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const q = query.trim();
  const search = useSearch(open ? q : "", "all");
  const items = useMemo<Item[]>(() => {
    const term = q.toLowerCase();
    const pages = navItems
      .filter((page) =>
        term
          ? (page.label + " " + page.en).toLowerCase().includes(term)
          : page.id !== "home",
      )
      .map((page) => ({
        key: "nav-" + page.id,
        title: page.label,
        hint: page.en,
        kind: "nav" as const,
        run: () => {
          onOpenChange(false);
          onNavigate(page.id);
        },
      }));
    const content = term
      ? [...search.items].sort(
          (a, b) =>
            Number(b.title.toLowerCase().includes(term)) -
              Number(a.title.toLowerCase().includes(term)) ||
            b.created.localeCompare(a.created),
        )
      : [...entries.slice(0, 3), ...threads.slice(0, 2)];
    const hits = content.slice(0, 30).map((entry) => ({
      key: entry.id,
      title: entry.title,
      kind: entry.kind,
      hint: term
        ? summaryText(entry, 100)
        : entry.kind === "article"
          ? "最新文章"
          : "社区话题",
      run: () => {
        onOpenChange(false);
        onOpen(entry.id);
      },
    }));
    return [...pages, ...hits];
  }, [entries, threads, q, search.items, onOpenChange, onNavigate, onOpen]);
  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);
  useEffect(() => {
    listRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="command-palette">
        <DialogTitle className="sr-only">搜索小站</DialogTitle>
        <DialogDescription className="sr-only">
          搜索博客与社区全文，或输入页面名称快速跳转。
        </DialogDescription>
        <div className="palette-input">
          <Search />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            maxLength={60}
            aria-label="搜索文章、帖子或页面"
            placeholder="搜索文章、帖子或页面…"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="station-results"
            aria-activedescendant={items[active] ? "cmd-" + active : undefined}
            onKeyDown={(e) => {
              if (
                !items.length ||
                e.nativeEvent.isComposing ||
                e.keyCode === 229
              )
                return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setActive(
                  (i) =>
                    (i + items.length + (e.key === "ArrowDown" ? 1 : -1)) %
                    items.length,
                );
              } else if (e.key === "Enter") {
                e.preventDefault();
                items[active]?.run();
              }
            }}
          />
          <DialogClose aria-label="关闭搜索">
            <X size={19} />
          </DialogClose>
        </div>
        <div className="palette-body" ref={listRef}>
          <p role="status">
            {!q
              ? "快速访问"
              : search.loading
                ? "正在搜索…"
                : search.error
                  ? "暂时无法搜索"
                  : items.length
                    ? "搜索结果 · " + items.length
                    : "没有找到相关内容，换个关键词试试。"}
          </p>
          {search.error && (
            <button className="station-link" onClick={search.retry}>
              重新搜索
            </button>
          )}
          <div id="station-results" role="listbox" aria-label="搜索结果">
            {items.map((item, i) => (
              <button
                key={item.key}
                type="button"
                role="option"
                tabIndex={-1}
                id={"cmd-" + i}
                onPointerMove={() => setActive(i)}
                onClick={item.run}
                aria-selected={i === active}
              >
                {item.kind === "article" ? (
                  <BookOpen />
                ) : item.kind === "thread" ? (
                  <MessageCircle />
                ) : (
                  <ArrowUpRight />
                )}
                <span>
                  <strong>
                    <Highlight text={item.title} query={q} />
                  </strong>
                  {q && (
                    <small>
                      <Highlight text={item.hint} query={q} />
                    </small>
                  )}
                </span>
                {!q && <small>{item.hint}</small>}
                {i === active && <CornerDownLeft />}
              </button>
            ))}
          </div>
        </div>
        <div className="palette-help">
          <span>↑ ↓　选择</span>
          <span>Enter　打开</span>
          <span>Esc　关闭</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
