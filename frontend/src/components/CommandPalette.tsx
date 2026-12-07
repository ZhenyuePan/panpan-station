import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Command,
  CornerDownLeft,
  MessageCircle,
  Search,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { navItems } from "./Navbar";
import { cn } from "@/lib/utils";
import { excerpt } from "@/lib/utils";
import type { Entry, Section } from "@/types";

type Item = {
  key: string;
  label: string;
  hint: string;
  kind: "nav" | Entry["kind"];
  run: () => void;
};

export default function CommandPalette({
  open,
  onOpenChange,
  entries,
  threads,
  onOpen,
  onNavigate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  entries: Entry[];
  threads: Entry[];
  onOpen: (id: string) => void;
  onNavigate: (s: Section) => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const close = () => onOpenChange(false);
    if (!q) {
      return [
        ...navItems
          .filter((n) => n.id !== "home")
          .map((n) => ({
            key: "nav-" + n.id,
            label: n.label,
            hint: n.en,
            kind: "nav" as const,
            run: () => {
              onNavigate(n.id);
              close();
            },
          })),
        ...entries.slice(0, 4).map((e) => ({
          key: e.id,
          label: e.title,
          hint: "最新文章",
          kind: e.kind,
          run: () => {
            onOpen(e.id);
            close();
          },
        })),
      ];
    }
    return [...entries, ...threads]
      .filter((e) =>
        (e.title + " " + e.tags + " " + e.body).toLowerCase().includes(q),
      )
      .slice(0, 12)
      .map((e) => ({
        key: e.id,
        label: e.title,
        hint: excerpt(e.body, 42),
        kind: e.kind,
        run: () => {
          onOpen(e.id);
          close();
        },
      }));
  }, [query, entries, threads, onOpen, onNavigate, onOpenChange]);

  useEffect(() => setActive(0), [query, open]);
  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="top-[18%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">搜索小站</DialogTitle>
        <label className="flex items-center gap-3 border-b border-tide-200 px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-electric" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索文章、帖子，或前往某个角落…"
            aria-label="搜索文章、帖子，或前往某个角落"
            aria-activedescendant={items[active] ? `cmd-${active}` : undefined}
            className="w-full bg-transparent text-base text-ink outline-none placeholder:text-gray-400"
            onKeyDown={(e) => {
              if (!items.length) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((v) => (v + 1) % items.length);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((v) => (v - 1 + items.length) % items.length);
              } else if (e.key === "Home") {
                e.preventDefault();
                setActive(0);
              } else if (e.key === "End") {
                e.preventDefault();
                setActive(items.length - 1);
              } else if (e.key === "Enter") {
                e.preventDefault();
                items[active]?.run();
              }
            }}
          />
        </label>
        <div ref={listRef} className="max-h-[52svh] overflow-y-auto p-2">
          <p className="p3r-display px-3 py-2 text-[9px] text-muted-foreground">
            {query ? "Found in this little universe" : "Quick jump"}
          </p>
          {items.map((item, i) => (
            <button
              key={item.key}
              id={`cmd-${i}`}
              data-index={i}
              onMouseEnter={() => setActive(i)}
              onClick={item.run}
              aria-selected={active === i}
              className={cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
                active === i ? "bg-tide-100" : "bg-transparent",
              )}
            >
              {item.kind === "article" ? (
                <BookOpen className="h-4 w-4 shrink-0 text-electric" />
              ) : item.kind === "thread" ? (
                <MessageCircle className="h-4 w-4 shrink-0 text-electric" />
              ) : (
                <ArrowUpRight className="h-4 w-4 shrink-0 text-electric" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink">
                  {item.label}
                </span>
                {query && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.hint}
                  </span>
                )}
              </span>
              {!query && (
                <span className="shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">
                  {item.hint}
                </span>
              )}
              {active === i && (
                <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-electric" />
              )}
            </button>
          ))}
          {query && !items.length && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              没有找到相关内容，换个关键词试试。
            </p>
          )}
        </div>
        <footer className="flex items-center gap-4 border-t border-tide-200 px-5 py-2.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Command className="h-3 w-3" />K 随时打开
          </span>
          <span>↑↓ 选择</span>
          <span>Enter 打开</span>
          <span className="ml-auto">Esc 关闭</span>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
