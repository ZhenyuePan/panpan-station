import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  Maximize2,
  Minimize2,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import AssistantAvatar from "./AssistantAvatar";
import type { Entry, SiteConfig } from "@/types";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { ChatMessage } from "@/lib/chat";
import "@/styles/assistant.css";

const Markdown = lazy(() => import("./Markdown"));

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  config: SiteConfig;
  messages: ChatMessage[];
  input: string;
  onInput: (v: string) => void;
  onSend: (text?: string) => void;
  onStop: () => void;
  onReset: () => void;
  thinking: boolean;
  status: string;
  error: string;
  tools: string[];
  reading: Entry | null;
  onOpen: (id: string) => void;
  editing: boolean;
};

export default function AgentSheet({
  open,
  onOpenChange,
  config,
  messages,
  input,
  onInput,
  onSend,
  onStop,
  onReset,
  thinking,
  status,
  error,
  tools,
  reading,
  onOpen,
  editing,
}: Props) {
  const compact = useMediaQuery("(max-width:639px)");
  const shell = useRef<HTMLDialogElement>(null);
  const [docked, setDocked] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const local = config.agentMode === "local";
  const last = messages.at(-1);
  const suggestions = reading
    ? [
        local ? "看看这篇的摘要和目录" : "总结一下当前内容的核心观点",
        "推荐几篇值得读的文章",
      ]
    : [
        "推荐几篇值得读的文章",
        "找找 KV Cache 相关的文章",
        "去社区看看大家在聊什么",
      ];

  // On phones the panel covers the page, so keep focus and scrolling inside.
  // The wider desktop sheet intentionally leaves the article interactive.
  useLayoutEffect(() => {
    const dialog = shell.current;
    if (!open || !compact || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open, compact]);

  // Scroll only the conversation, keeping the page at the reader's position.
  useLayoutEffect(() => {
    const list = log.current;
    if (!open || !list) return;
    const answer = list.querySelector<HTMLElement>(".guide-answer:last-child");
    list.scrollTop = answer ? answer.offsetTop - 12 : list.scrollHeight;
  }, [messages, thinking, status, error, open, compact]);
  useEffect(() => {
    if (!open || compact) return;
    const trigger = document.activeElement;
    if (window.matchMedia("(pointer:fine)").matches)
      inputRef.current?.focus({ preventScroll: true });
    return () => {
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        document.activeElement === document.body
      )
        trigger.focus({ preventScroll: true });
    };
  }, [open, compact]);
  useEffect(() => {
    if (!open || compact) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        !e.isComposing &&
        !document.querySelector('[role="dialog"][data-state="open"]')
      ) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange, compact]);

  if (!open) return null;
  const expand = docked ? "切换为悬浮窗口" : "停靠为侧边栏";
  const panel = (
    <aside
      aria-label="小潘助手"
      className={"guide-panel" + (docked ? " is-docked" : "")}
    >
      <header>
        <AssistantAvatar />
        <div className="guide-brand">
          <h2>小潘助手</h2>
          <small>{local ? "本地向导" : config.model || "DeepSeek"}</small>
        </div>
        {messages.length > 0 && (
          <button aria-label="开启新对话" title="开启新对话" onClick={onReset}>
            <RotateCcw size={16} />
          </button>
        )}
        <button
          className="guide-expand"
          aria-label={expand}
          title={expand}
          onClick={() => setDocked(!docked)}
        >
          {docked ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
        </button>
        <button
          aria-label={editing ? "返回编辑" : "收起助手"}
          title={editing ? "返回编辑" : "收起助手"}
          onClick={() => onOpenChange(false)}
        >
          {editing ? <span>返回编辑</span> : <X size={19} />}
        </button>
      </header>
      <div className="guide-scroll" ref={log}>
        {messages.length === 0 && (
          <div className="guide-welcome">
            <h3>
              {editing
                ? "一起打磨这篇草稿吧"
                : reading
                  ? "一起读这篇吧"
                  : "你好，我是小潘"}
            </h3>
            <p>
              {editing
                ? "发送前可以改写下方选段。原稿保留在编辑器里。"
                : local
                  ? "我能按关键词找文章、带你逛社区。打开一篇文章，我还可以列出摘要和目录。"
                  : "我可以查找站内文章和讨论，陪你理清正在读的内容。"}{" "}
            </p>
            {!editing &&
              suggestions.map((q) => (
                <button key={q} onClick={() => onSend(q)}>
                  {q}
                  <ArrowUpRight size={16} />
                </button>
              ))}
          </div>
        )}
        <div role="log" aria-label="对话记录" aria-relevant="additions">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="guide-question">
                {m.content}
              </div>
            ) : (
              <div key={i} className="guide-answer">
                <Suspense fallback={<span>{m.content}</span>}>
                  <Markdown text={m.content} onEntry={onOpen} />
                </Suspense>
              </div>
            ),
          )}
        </div>
        {tools.length > 0 && (
          <div className="guide-tools">
            {tools.map((t, i) => (
              <span key={i}>
                <Check size={12} />
                {t}
              </span>
            ))}
          </div>
        )}
        {thinking && (
          <p className="guide-status" role="status">
            <span className="thinking-bubbles" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            {status || "小潘正在思考…"}
          </p>
        )}
        {error && (
          <p className="guide-error" role="alert">
            {error}
            {last?.role === "user" && (
              <button
                onClick={() => {
                  onInput(last.content);
                  inputRef.current?.focus();
                }}
              >
                重新编辑
              </button>
            )}
          </p>
        )}
      </div>
      {reading && !editing && (
        <div className="guide-reading">
          <BookOpen size={15} />
          <span>正在读《{reading.title}》</span>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
      >
        <textarea
          ref={inputRef}
          aria-label="发消息给小潘"
          placeholder={local ? "输入站内关键词…" : "有什么想问的？"}
          rows={2}
          value={input}
          maxLength={3500}
          onChange={(e) => onInput(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              e.keyCode !== 229
            ) {
              e.preventDefault();
              onSend();
            }
          }}
        />
        <div>
          <small>{local ? "仅检索本站公开内容" : "Shift + Enter 换行"}</small>
          {thinking ? (
            <button
              key="stop"
              type="button"
              onClick={onStop}
              aria-label="停止回答"
            >
              <Square size={13} fill="currentColor" />
            </button>
          ) : (
            <button
              key="send"
              type="submit"
              disabled={!input.trim()}
              aria-label="发送消息"
            >
              <ArrowUp size={19} />
            </button>
          )}
        </div>
      </form>
    </aside>
  );
  if (!compact) return panel;
  return (
    <dialog
      ref={shell}
      className="guide-shell"
      aria-label="小潘助手"
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
    >
      {panel}
    </dialog>
  );
}
