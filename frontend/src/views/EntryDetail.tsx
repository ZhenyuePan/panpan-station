import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  Clock3,
  Heart,
  Link2,
  List,
  LoaderCircle,
  MessageCircle,
  Minus,
  PencilLine,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import ArticleMarkdown, {
  type HeadingItem,
} from "@/components/ArticleMarkdown";
import UserAvatar from "@/components/UserAvatar";
import { entryUrl, formatDate, readingMinutes, tagsOf } from "@/lib/entries";
import { follow } from "@/lib/routes";
import { useReading } from "@/hooks/useReading";
import { useRestoreScroll } from "@/hooks/useNavigation";
import type { Entry, Reply, Summary, User } from "@/types";
import "@/styles/reader.css";

type Props = {
  detail: { entry: Entry; replies: Reply[] } | null;
  detailError: string;
  siblings: Summary[];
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
  onTag: (tag: string) => void;
  onRetry: () => void;
};

export default function EntryDetail(props: Props) {
  if (!props.detail)
    return (
      <main className="reader-pending">
        <section className="surface">
          {props.detailError ? (
            <>
              <h1>{props.detailError}</h1>
              <button className="station-button" onClick={props.onRetry}>
                重新加载
              </button>
              <button className="station-link" onClick={props.onBack}>
                返回列表
              </button>
            </>
          ) : (
            <p role="status">
              <LoaderCircle className="animate-spin" size={20} />
              正在打开内容…
            </p>
          )}
        </section>
      </main>
    );
  return <Reader {...props} detail={props.detail} />;
}

function Reader({
  detail,
  user,
  siblings,
  working,
  onBack,
  onTag,
  onOpen,
  onEdit,
  onLike,
  onChat,
  ...replyProps
}: Props & { detail: NonNullable<Props["detail"]> }) {
  const { entry, replies } = detail;
  const thread = entry.kind === "thread";
  const draft = entry.status === "draft";
  const [headings, setHeadings] = useState<HeadingItem[]>([]);
  const [fontSize, setFontSize] = useState(() => {
    try {
      const stored = Number(localStorage.getItem("panpan:font"));
      if (stored >= 15 && stored <= 22) return stored;
    } catch {
      /* Use the default reading size. */
    }
    return 17;
  });
  const [copied, setCopied] = useState<"idle" | "ok" | "manual">("idle");
  const body = useRef<HTMLDivElement>(null);
  const mobileToc = useRef<HTMLDetailsElement>(null);
  const { progress, activeId, toc } = useReading(body, headings);
  const showToc = !thread && headings.length > 0;
  const characters = Array.from(entry.body.replace(/\s/g, "")).length;
  const canEdit =
    !!user && (user.role === "admin" || entry.authorId === user.id);
  const index = siblings.findIndex((item) => item.id === entry.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  useRestoreScroll(true);

  useEffect(() => {
    if (copied === "idle") return;
    const timeout = setTimeout(() => setCopied("idle"), 2300);
    return () => clearTimeout(timeout);
  }, [copied]);
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id === "replies" || headings.some((h) => h.id === id)) {
      document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    }
  }, [headings]);

  function changeFont(size: number) {
    setFontSize(size);
    try {
      localStorage.setItem("panpan:font", String(size));
    } catch {
      /* The current page still updates. */
    }
  }
  function jump(id: string) {
    if (mobileToc.current) mobileToc.current.open = false;
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + (id ? "#" + id : ""),
    );
    if (id) document.getElementById(id)?.scrollIntoView();
    else window.scrollTo({ top: 0 });
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied("ok");
    } catch {
      setCopied("manual");
    }
  }
  const contents = headings.map((h) => (
    <a
      key={h.id}
      href={"#" + h.id}
      data-level={h.level}
      aria-current={activeId === h.id ? "location" : undefined}
      onClick={(e) => follow(e, () => jump(h.id))}
    >
      {h.text}
    </a>
  ));
  const actions = (
    <>
      {!draft && (
        <button
          type="button"
          onClick={onLike}
          aria-pressed={!!entry.liked}
          disabled={working}
        >
          <Heart fill={entry.liked ? "currentColor" : "none"} />
          {entry.liked ? "已喜欢" : "喜欢"}
          {entry.likes > 0 && " " + entry.likes}
        </button>
      )}
      {!draft && (
        <button type="button" onClick={() => jump("replies")}>
          <MessageCircle />
          回复{entry.replyCount > 0 && " " + entry.replyCount}
        </button>
      )}
      <button type="button" onClick={() => void copyLink()}>
        {copied === "ok" ? <Check /> : <Link2 />}
        {copied === "ok"
          ? "已复制"
          : copied === "manual"
            ? "请复制地址栏"
            : "复制链接"}
      </button>
    </>
  );
  const ask = () => onChat("帮我总结一下当前内容的核心观点和关键细节");
  return (
    <main className={"reader" + (thread ? " reader-thread" : "")}>
      <div
        className="reader-progress"
        role="progressbar"
        aria-label="阅读进度"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div style={{ transform: "scaleX(" + progress / 100 + ")" }} />
      </div>
      <div className="station-wrap reader-layout">
        <div className="reader-column">
          <article className="surface reader-paper">
            <header className="reader-head">
              <div className="reader-tools">
                <a
                  href={thread ? "/forum" : "/blog"}
                  onClick={(e) => follow(e, onBack)}
                >
                  <ChevronLeft />
                  {thread ? "返回社区" : "返回博客"}
                </a>
                {draft && <strong>草稿</strong>}
                {canEdit && (
                  <button
                    className="reader-edit"
                    type="button"
                    onClick={onEdit}
                  >
                    <PencilLine />
                    编辑
                  </button>
                )}
                <div className="font-size" role="group" aria-label="正文字号">
                  <button
                    onClick={() => changeFont(fontSize - 1)}
                    aria-label="缩小字号"
                    disabled={fontSize <= 15}
                  >
                    <Minus />
                  </button>
                  <button
                    onClick={() => changeFont(17)}
                    title="恢复默认字号"
                    aria-label={"恢复默认字号，当前 " + fontSize + "px"}
                  >
                    {fontSize}px
                  </button>
                  <button
                    onClick={() => changeFont(fontSize + 1)}
                    aria-label="放大字号"
                    disabled={fontSize >= 22}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <h1>
                {entry.title.split(/(?<=[，。！？：])/u).map((part, index) => (
                  <span key={index}>{part}</span>
                ))}
              </h1>
              <div className="entry-meta">
                <strong>
                  <UserAvatar
                    name={entry.author}
                    avatar={entry.authorAvatar}
                    size="xs"
                  />
                  {entry.author}
                </strong>
                <time dateTime={entry.created}>
                  <CalendarDays />
                  {formatDate(entry.created)}
                </time>
                <span>
                  <Clock3 />
                  {readingMinutes(characters)} 分钟阅读
                </span>
                <span>{characters.toLocaleString("zh-CN")} 字</span>
              </div>
              {entry.tags && (
                <div className="entry-tags">
                  {tagsOf(entry.tags).map((tag) => (
                    <button key={tag} onClick={() => onTag(tag)}>
                      <span>#</span>
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </header>
            {showToc && (
              <details className="mobile-toc" ref={mobileToc}>
                <summary>
                  <List size={17} />
                  文章目录 · {headings.length} 节<ChevronDown size={17} />
                </summary>
                <nav aria-label="文章目录" className="toc">
                  {contents}
                </nav>
              </details>
            )}
            <div className="reader-body" ref={body} style={{ fontSize }}>
              <ArticleMarkdown
                text={entry.body}
                onEntry={onOpen}
                onHeadings={setHeadings}
              />
            </div>
            <div className="reader-actions">
              {actions}
              {!draft && (
                <button type="button" onClick={ask}>
                  <Sparkles />
                  问问小潘
                </button>
              )}
            </div>
          </article>
          {!thread && (previous || next) && (
            <nav className="reader-neighbors" aria-label="上下篇导航">
              {previous && (
                <a
                  className="surface"
                  href={entryUrl(previous.id)}
                  onClick={(e) => follow(e, () => onOpen(previous.id))}
                >
                  <span>
                    <ArrowLeft />
                    上一篇
                  </span>
                  <strong>{previous.title}</strong>
                </a>
              )}
              {next && (
                <a
                  className="surface next-note"
                  href={entryUrl(next.id)}
                  onClick={(e) => follow(e, () => onOpen(next.id))}
                >
                  <span>
                    下一篇
                    <ArrowRight />
                  </span>
                  <strong>{next.title}</strong>
                </a>
              )}
            </nav>
          )}
          {!draft && (
            <Replies
              {...replyProps}
              user={user}
              working={working}
              entry={entry}
              replies={replies}
              onOpen={onOpen}
            />
          )}
        </div>
        <aside className="reader-side">
          <section className="surface side-panel">
            {showToc && (
              <>
                <h2>
                  <List />
                  文章目录
                </h2>
                <nav aria-label="文章目录" className="toc" ref={toc}>
                  {contents}
                </nav>
              </>
            )}
            <div className="reader-status">
              阅读进度 <strong>{progress}%</strong>
            </div>
            <div className="reader-buttons">
              {actions}
              {!draft && (
                <button type="button" onClick={ask}>
                  <Sparkles />
                  问问小潘
                </button>
              )}
              <button type="button" onClick={() => jump("")}>
                <ArrowUp />
                回到顶部
              </button>
            </div>
          </section>
        </aside>
      </div>
      {progress > 5 && (
        <button
          className="reader-top"
          onClick={() => jump("")}
          aria-label="回到顶部"
        >
          <ArrowUp size={20} />
        </button>
      )}
    </main>
  );
}

function Replies({
  entry,
  replies,
  user,
  onOpen,
  working,
  reply,
  replyError,
  onReply,
  onSubmitReply,
}: Pick<
  Props,
  | "user"
  | "onOpen"
  | "working"
  | "reply"
  | "replyError"
  | "onReply"
  | "onSubmitReply"
> & { entry: Entry; replies: Reply[] }) {
  const tooLong =
    reply.length > 2500 &&
    new TextEncoder().encode(reply.trim()).length > 10000;
  return (
    <section
      id="replies"
      aria-label="评论与回复"
      className="surface reader-replies"
    >
      <h2>
        <MessageCircle size={19} />
        {entry.kind === "thread" ? "讨论回复" : "一起聊聊"}{" "}
        {entry.replyCount > 0 && <span>{entry.replyCount}</span>}
      </h2>
      {replies.length === 0 && <p>还没有回复。欢迎留下你的想法或问题。</p>}
      {replies.map((r) => (
        <div key={r.id} className="reader-comment">
          <UserAvatar name={r.author} avatar={r.authorAvatar} size="sm" />
          <div>
            <div className="entry-meta">
              <strong>{r.author}</strong>
              {entry.kind === "thread" && r.author === entry.author && (
                <span>楼主</span>
              )}
              <time dateTime={r.created}>{formatDate(r.created)}</time>
            </div>
            <ArticleMarkdown text={r.body} onEntry={onOpen} />
          </div>
        </div>
      ))}
      <form className="reply-form" onSubmit={onSubmitReply}>
        <textarea
          aria-label="回复内容"
          placeholder={user ? "分享你的想法…" : "登录后，留下你的想法…"}
          value={reply}
          onChange={(e) => onReply(e.target.value)}
          rows={3}
          maxLength={5000}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              (e.metaKey || e.ctrlKey) &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div>
          {replyError || tooLong ? (
            <p role="alert">{tooLong ? "回复不能超过 10 KB" : replyError}</p>
          ) : (
            <span>支持 Markdown 和代码块</span>
          )}
          <button
            type="submit"
            className="station-button"
            disabled={working || tooLong || (!!user && !reply.trim())}
          >
            {working ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
            {user ? "发送回复" : "登录后回复"}
          </button>
        </div>
      </form>
    </section>
  );
}
