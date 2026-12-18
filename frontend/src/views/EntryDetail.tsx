import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  ChevronLeft,
  Clock,
  FileText,
  Heart,
  Link2,
  List,
  LoaderCircle,
  MessageCircle,
  Pencil,
  Send,
  Sparkles,
} from "lucide-react";
import Markdown from "@/components/Markdown";
import UserAvatar from "@/components/UserAvatar";
import type { HeadingItem } from "@/components/ArticleMarkdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Entry, Reply, User } from "@/types";

const ArticleMarkdown = lazy(() => import("@/components/ArticleMarkdown"));

const formatFullDate = (value: string) =>
  new Date(value).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const formatShortDate = (value: string) =>
  new Date(value).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

export default function EntryDetail({
  detail,
  detailError,
  siblings = [],
  user,
  working,
  reply,
  replyError,
  onReply,
  onSubmitReply,
  onLike,
  onChat,
  onEdit,
  onBack,
  onOpen,
}: {
  detail: { entry: Entry; replies: Reply[] } | null;
  detailError: string;
  siblings?: Entry[];
  user: User | null;
  working: boolean;
  reply: string;
  replyError: string;
  onReply: (v: string) => void;
  onSubmitReply: (e: FormEvent) => void;
  onLike: () => void;
  onChat: (prompt: string) => void;
  onEdit: () => void;
  onBack: () => void;
  onOpen: (id: string) => void;
}) {
  const [progress, setProgress] = useState(0);
  const [headings, setHeadings] = useState<HeadingItem[]>([]);
  const [activeId, setActiveId] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!detail) {
      setHeadings([]);
      setActiveId("");
    }
  }, [detail]);

  const handleHeadings = useCallback((items: HeadingItem[]) => {
    setHeadings(items);
    setActiveId(items[0]?.id ?? "");
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(
        total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0,
      );

      if (headings.length > 0) {
        let current = headings[0].id;
        for (const h of headings) {
          const el = document.getElementById(h.id);
          if (el && el.getBoundingClientRect().top <= 130) {
            current = h.id;
          }
        }
        setActiveId(current);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [detail, headings]);

  const { prevEntry, nextEntry } = useMemo(() => {
    if (!detail || siblings.length < 2)
      return { prevEntry: null, nextEntry: null };
    const idx = siblings.findIndex((e) => e.id === detail.entry.id);
    if (idx < 0) return { prevEntry: null, nextEntry: null };
    return {
      prevEntry: idx > 0 ? siblings[idx - 1] : null,
      nextEntry: idx < siblings.length - 1 ? siblings[idx + 1] : null,
    };
  }, [detail, siblings]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isThread = detail?.entry.kind === "thread";
  const backLabel = isThread ? "返回社区" : "返回博客";
  const charCount = detail ? detail.entry.body.replace(/\s+/g, "").length : 0;
  const readMins = Math.max(1, Math.round(charCount / 400));
  const tags = detail ? detail.entry.tags.split(",").filter(Boolean) : [];
  const canEdit =
    !!user &&
    !!detail &&
    (user.role === "admin" || user.id === detail.entry.authorId);

  return (
    <div
      className={cn(
        "publication entrydetail min-h-screen pb-24 pt-16 text-ink",
        isThread && "discussion",
      )}
    >
      {/* Crisp top reading progress bar directly beneath the solid navbar */}
      <div
        className="fixed inset-x-0 top-16 z-40 h-[2.5px] bg-gray-200/70"
        role="progressbar"
        aria-label="阅读进度"
        aria-valuenow={Math.round(progress * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full bg-gradient-to-r from-[#0089db] via-[#0047cc] to-[#22d3ee] transition-[width] duration-150"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {!detail ? (
        <div className="mx-auto max-w-4xl px-4 pt-12 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-gray-500 transition-colors hover:text-electric"
          >
            <ChevronLeft className="h-4 w-4" />
            返回列表
          </button>
          <div className="flex min-h-[42vh] items-center justify-center rounded-xl border border-gray-200 bg-white p-10 text-center shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            {detailError ? (
              <div>
                <p className="mb-4 text-sm text-crimson">{detailError}</p>
                <Button variant="outline" onClick={onBack}>
                  返回列表
                </Button>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-gray-500">
                <LoaderCircle className="h-4 w-4 animate-spin text-electric" />
                正在打开内容…
              </p>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Clean Editorial Header Band */}
          <header className="border-b border-gray-200/80 bg-white">
            <div className="mx-auto max-w-[1112px] px-4 py-8 sm:px-6 sm:py-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 transition-colors hover:text-electric"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {backLabel}
                </button>

                <div className="flex items-center gap-2">
                  {detail.entry.status === "draft" && (
                    <span className="rounded bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      草稿
                    </span>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={onEdit}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-[#0052d9] hover:text-electric"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      编辑
                    </button>
                  )}
                </div>
              </div>

              {tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-[#e5eef6] px-2.5 py-0.5 text-xs font-medium text-ink"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <p className="p3r-display mt-8 text-[10px] text-electric">
                {isThread ? "02 / Discussion" : "01 / Field Notes"}
              </p>
              <h1 className="mt-4 max-w-4xl text-2xl font-bold leading-snug tracking-tight text-ink sm:text-4xl sm:leading-[1.25]">
                {detail.entry.title}
              </h1>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500 sm:text-sm">
                <span className="inline-flex items-center gap-2 font-medium text-gray-800">
                  <UserAvatar
                    name={detail.entry.author}
                    avatar={detail.entry.authorAvatar}
                    size="xs"
                  />
                  {detail.entry.author}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-gray-400" />
                  <time dateTime={detail.entry.created}>
                    {formatFullDate(detail.entry.created)}
                  </time>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gray-400" />
                  {readMins} 分钟阅读
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-gray-400" />约{" "}
                  {charCount.toLocaleString("zh-CN")} 字
                </span>
              </div>
            </div>
          </header>

          {/* 2-Column Main Reading Grid */}
          <div className="mx-auto grid max-w-[1112px] gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16">
            <main className="min-w-0 space-y-6">
              {/* Collapsible mobile TOC when headings exist */}
              {!isThread && headings.length >= 2 && (
                <details className="rounded-xl border border-gray-200/90 bg-white px-5 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] lg:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <List className="h-4 w-4 text-electric" />
                      文章目录（{headings.length} 节）
                    </span>
                    <span className="text-[11px] font-normal text-gray-400">
                      展开 / 收起
                    </span>
                  </summary>
                  <nav className="mt-3 space-y-1 border-t border-gray-100 pt-3">
                    {headings.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => scrollToHeading(h.id)}
                        className={cn(
                          "block w-full truncate rounded py-1 text-left text-xs transition-colors hover:text-electric",
                          h.level === 3
                            ? "pl-5 text-gray-500"
                            : "pl-2 text-gray-700",
                        )}
                      >
                        {h.text}
                      </button>
                    ))}
                  </nav>
                </details>
              )}

              {/* Article Paper */}
              <article className="min-w-0 overflow-hidden bg-white">
                <div className="min-w-0 max-w-[760px] py-4">
                  <Suspense
                    fallback={
                      <p className="whitespace-pre-wrap text-sm leading-7 text-gray-600">
                        {detail.entry.body}
                      </p>
                    }
                  >
                    <ArticleMarkdown
                      key={detail.entry.id}
                      text={detail.entry.body}
                      onEntry={onOpen}
                      onHeadings={handleHeadings}
                    />
                  </Suspense>
                </div>

                {/* Bottom Action Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-5 py-4 sm:px-10">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onLike}
                      disabled={working}
                      aria-pressed={!!detail.entry.liked}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-all",
                        detail.entry.liked
                          ? "border-flame bg-flame/10 text-flame"
                          : "border-gray-200 bg-white text-gray-700 hover:border-[#0052d9] hover:text-electric",
                      )}
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4",
                          detail.entry.liked && "fill-current",
                        )}
                      />
                      <span>{detail.entry.likes} 喜欢</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onChat("帮我总结一下当前内容的核心观点和关键细节")
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/70 px-4 py-1.5 text-sm font-medium text-electric transition-colors hover:bg-blue-100/80"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>和小潘聊聊这篇</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void copyLink()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-gray-300 hover:text-gray-900"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-600">已复制链接</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" />
                        <span>复制链接</span>
                      </>
                    )}
                  </button>
                </div>
              </article>

              {/* Prev / Next Navigation */}
              {(prevEntry || nextEntry) && (
                <nav
                  aria-label="上下篇导航"
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {prevEntry ? (
                    <button
                      type="button"
                      onClick={() => onOpen(prevEntry.id)}
                      className="group flex flex-col items-start rounded-xl border border-gray-200/90 bg-white p-4 text-left shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-all hover:border-[#0089db]"
                    >
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 group-hover:text-[#0089db]">
                        <ArrowLeft className="h-3 w-3" />
                        上一篇
                      </span>
                      <span className="mt-1.5 line-clamp-1 text-sm font-semibold text-ink group-hover:text-electric">
                        {prevEntry.title}
                      </span>
                    </button>
                  ) : (
                    <div className="hidden sm:block" />
                  )}

                  {nextEntry && (
                    <button
                      type="button"
                      onClick={() => onOpen(nextEntry.id)}
                      className="group flex flex-col items-end rounded-xl border border-gray-200/90 bg-white p-4 text-right shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-all hover:border-[#0089db]"
                    >
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 group-hover:text-[#0089db]">
                        下一篇
                        <ArrowRight className="h-3 w-3" />
                      </span>
                      <span className="mt-1.5 line-clamp-1 text-sm font-semibold text-ink group-hover:text-electric">
                        {nextEntry.title}
                      </span>
                    </button>
                  )}
                </nav>
              )}

              {/* Replies / Discussion Card */}
              <section
                id="replies"
                aria-label="评论与回复"
                className="scroll-mt-24 overflow-hidden border-t-2 border-navy bg-white"
              >
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-8">
                  <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                    <MessageCircle className="h-4 w-4 text-electric" />
                    {isThread ? "讨论回复" : "一起聊聊"}
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                      {detail.replies.length}
                    </span>
                  </h2>
                </div>

                <div className="px-5 py-6 sm:px-8">
                  {detail.replies.length === 0 ? (
                    <p className="py-4 text-center text-sm text-gray-400">
                      还没有回复。欢迎留下你的思考或提问。
                    </p>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {detail.replies.map((r) => (
                        <div
                          key={r.id}
                          className="flex gap-3.5 py-5 first:pt-0 last:pb-0"
                        >
                          <UserAvatar
                            name={r.author}
                            avatar={r.authorAvatar}
                            size="sm"
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="mb-1.5 flex items-center gap-2 text-xs">
                              <span className="font-semibold text-gray-900">
                                {r.author}
                              </span>
                              {isThread && r.author === detail.entry.author && (
                                <span className="text-electric">楼主</span>
                              )}
                              <span className="text-gray-400">
                                {formatShortDate(r.created)}
                              </span>
                            </div>
                            <Markdown text={r.body} onEntry={onOpen} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Composite Reply Box */}
                  <form
                    onSubmit={onSubmitReply}
                    className="mt-6 rounded-xl border border-gray-200 bg-white transition-all focus-within:border-[#0052d9] focus-within:ring-2 focus-within:ring-[#0052d9]/10"
                  >
                    <textarea
                      placeholder={
                        user
                          ? "分享你的想法…（支持 Markdown）"
                          : "登录后，留下你的想法…"
                      }
                      value={reply}
                      onChange={(e) => onReply(e.target.value)}
                      maxLength={5000}
                      rows={3}
                      aria-label="回复内容"
                      className="block w-full resize-none bg-transparent px-4 pb-2 pt-3 text-sm text-ink outline-none placeholder:text-gray-400"
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-3.5 py-2.5">
                      <span className="text-xs text-crimson" role="alert">
                        {replyError || (
                          <span className="text-gray-400">
                            支持 Markdown 与代码块
                          </span>
                        )}
                      </span>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={working || (!!user && !reply.trim())}
                        className="rounded-lg bg-electric px-4 text-white hover:bg-[#003cab]"
                      >
                        {working ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {user ? "发送回复" : "登录后回复"}
                      </Button>
                    </div>
                  </form>
                </div>
              </section>
            </main>

            {/* Right Sticky Sidebar (Desktop): Interactive TOC + Reading Controls */}
            <aside className="hidden space-y-5 lg:sticky lg:top-24 lg:block lg:self-start">
              {!isThread && headings.length >= 2 && (
                <section className="side-section">
                  <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <List className="h-3.5 w-3.5 text-electric" />
                    文章目录
                  </h2>
                  <nav
                    aria-label="文章目录"
                    className="max-h-[52vh] space-y-0.5 overflow-y-auto border-l border-gray-100"
                  >
                    {headings.map((h) => {
                      const active = activeId === h.id;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => scrollToHeading(h.id)}
                          className={cn(
                            "-ml-px block w-full truncate border-l-2 py-1.5 pr-2 text-left text-xs transition-colors",
                            h.level === 3 ? "pl-5" : "pl-3",
                            active
                              ? "border-[#0052d9] font-semibold text-electric"
                              : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900",
                          )}
                          title={h.text}
                        >
                          {h.text}
                        </button>
                      );
                    })}
                  </nav>
                </section>
              )}

              {/* Compact reading progress & quick actions */}
              <section className="side-section">
                <div className="mb-2 flex items-center justify-between text-xs text-gray-500">
                  <span>阅读进度</span>
                  <span className="font-mono font-semibold text-ink">
                    {Math.round(progress * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full bg-gradient-to-r from-[#0089db] to-[#001eb0] transition-[width] duration-150"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>

                <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-3">
                  <button
                    type="button"
                    onClick={onLike}
                    disabled={working}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                      detail.entry.liked
                        ? "bg-flame/10 text-flame"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Heart
                        className={cn(
                          "h-3.5 w-3.5",
                          detail.entry.liked && "fill-current",
                        )}
                      />
                      喜欢这篇
                    </span>
                    <span>{detail.entry.likes}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById("replies")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageCircle className="h-3.5 w-3.5" />
                      去评论区
                    </span>
                    <span>{detail.replies.length}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChat("帮我解释一下当前内容的核心观点")}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-electric transition-colors hover:bg-blue-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    问小潘这篇
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      window.scrollTo({ top: 0, behavior: "smooth" })
                    }
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-900"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                    回到顶部
                  </button>
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
