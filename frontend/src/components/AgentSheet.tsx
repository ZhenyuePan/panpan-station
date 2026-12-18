import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import Markdown from "./Markdown";
import MiniBot from "./MiniBot";
import { cn } from "@/lib/utils";
import type { Entry, SiteConfig } from "@/types";

export type ChatMessage = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "推荐几篇值得读的文章",
  "找找 KV Cache 相关的文章",
  "去社区看看大家在聊什么",
];

// Non-modal Tencent Cloud AI-assistant style floating panel:
// no dimmed backdrop, page stays scrollable/interactive, supports floating
// card (default) and full-height right-docked mode.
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
  reduced,
}: {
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
  reduced: boolean;
}) {
  const [docked, setDocked] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      bottom.current?.scrollIntoView({
        behavior: reduced ? "instant" : "smooth",
      });
    }
  }, [messages, thinking, status, open, reduced]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          role="complementary"
          aria-label="小潘 AI 助手"
          initial={reduced ? false : { opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "fixed z-[1100] flex flex-col overflow-hidden bg-white text-ink",
            "shadow-[0_12px_48px_-8px_rgba(15,23,42,0.22),0_0_0_1px_rgba(37,99,235,0.12)]",
            docked
              ? "bottom-0 right-0 top-16 w-[440px] max-w-full rounded-none border-l border-t border-blue-100"
              : "bottom-3 right-3 sm:bottom-5 sm:right-5 h-[min(660px,calc(100dvh-88px))] w-[400px] max-w-[calc(100vw-24px)] rounded-lg border border-blue-100/90",
          )}
        >
          {/* Top accent line reminiscent of Tencent Cloud AI assistant */}
          <div
            className="h-[3px] w-full shrink-0 bg-gradient-to-r from-[#0052d9] via-[#2563eb] to-[#22d3ee]"
            aria-hidden="true"
          />

          {/* Airy light-blue-to-white header */}
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-blue-100/80 bg-gradient-to-r from-[#eef5ff] via-[#f5f9ff] to-white px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <MiniBot />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-sm font-bold text-gray-900">
                    小潘助手
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-100/80 px-2 py-0.5 text-[10px] font-medium text-[#0052d9]">
                    <span className="h-1.5 w-1.5 rounded-full bg-electric" />
                    {config.agentMode === "local"
                      ? "本地向导"
                      : config.model.toUpperCase()}
                  </span>
                </div>
                <p className="truncate text-[11px] text-gray-500">
                  站内智能检索与阅读向导
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={onReset}
                  title="开启新对话"
                  aria-label="开启新对话"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-blue-100/60 hover:text-[#0052d9]"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDocked((v) => !v)}
                title={docked ? "切换为悬浮窗口" : "停靠为侧边栏"}
                aria-label={docked ? "切换为悬浮窗口" : "停靠为侧边栏"}
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-blue-100/60 hover:text-[#0052d9] sm:flex"
              >
                {docked ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                title="收起助手"
                aria-label="收起助手"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-blue-100/60 hover:text-gray-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Scrollable conversation area */}
          <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f9fc] px-4 py-4">
            {messages.length === 0 && (
              <div className="space-y-4">
                <div className="rounded-xl border border-blue-100/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0052d9]">
                    <Sparkles className="h-3.5 w-3.5" />
                    欢迎使用智能向导
                  </div>
                  <p className="text-sm leading-6 text-gray-700">
                    你好！我是小潘，已经读过站里的全部文章。可以直接问我技术笔记、搜索站内内容，或帮你跳转到社区讨论。
                  </p>
                </div>

                <div>
                  <p className="mb-2 px-1 text-[11px] font-medium text-gray-400">
                    你可以这样问我
                  </p>
                  <div className="space-y-2">
                    {SUGGESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onSend(q)}
                        className="group flex w-full items-center justify-between rounded-xl border border-gray-200/80 bg-white px-3.5 py-2.5 text-left text-sm text-gray-700 transition-all hover:border-[#0052d9]/40 hover:bg-blue-50/40 hover:text-[#0052d9]"
                      >
                        <span>{q}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0052d9]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex flex-col",
                    m.role === "user" ? "items-end" : "items-start",
                  )}
                >
                  {m.role === "assistant" && (
                    <span className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[#0052d9]">
                      <Sparkles className="h-3 w-3" />
                      小潘
                    </span>
                  )}
                  <div
                    className={cn(
                      "max-w-[90%] rounded-lg px-3.5 py-2.5 text-sm",
                      m.role === "user"
                        ? "rounded-br-sm bg-electric text-white shadow-sm"
                        : "rounded-bl-sm border border-gray-200/80 bg-white text-gray-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
                    )}
                  >
                    <Markdown
                      text={m.content}
                      onEntry={onOpen}
                      className={m.role === "user" ? "chat-inverted" : ""}
                    />
                  </div>
                </div>
              ))}
            </div>

            {tools.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tools.map((t, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-100 bg-white px-2.5 py-0.5 text-[11px] text-gray-500"
                  >
                    <Check className="h-3 w-3 text-emerald-500" />
                    {t}
                  </span>
                ))}
              </div>
            )}

            {thinking && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs text-gray-600 shadow-sm">
                <span className="thinking-bubbles" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                {status || "小潘正在思考…"}
              </div>
            )}

            {error && (
              <p
                className="mt-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-crimson"
                role="alert"
              >
                {error}
              </p>
            )}
            <div ref={bottom} />
          </div>

          {/* Reading context strip */}
          {reading && (
            <div className="flex shrink-0 items-center gap-2 border-t border-blue-100 bg-blue-50/70 px-4 py-2 text-[11px] text-[#0052d9]">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">当前阅读：{reading.title}</span>
            </div>
          )}

          {/* Tencent Cloud style composite input box */}
          <div className="shrink-0 border-t border-gray-100 bg-white p-3">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                onSend();
              }}
              className="rounded-xl border border-gray-200 bg-white transition-all focus-within:border-[#0052d9] focus-within:ring-2 focus-within:ring-[#0052d9]/15"
            >
              <textarea
                ref={inputRef}
                aria-label="发消息给小潘"
                placeholder="输入问题，按 Enter 发送…"
                rows={2}
                value={input}
                onChange={(e) => onInput(e.target.value)}
                maxLength={3500}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    onSend();
                  }
                }}
                className="block w-full resize-none bg-transparent px-3.5 pb-1 pt-2.5 text-sm text-gray-800 outline-none placeholder:text-gray-400"
              />
              <div className="flex items-center justify-between px-3 pb-2 pt-1">
                <span className="text-[11px] text-gray-400">
                  {config.agentMode === "local"
                    ? "本地检索模式 · 不消耗 Token"
                    : "Shift + Enter 换行"}
                </span>
                {thinking ? (
                  <button
                    type="button"
                    onClick={onStop}
                    aria-label="停止回答"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-flame text-white transition-colors hover:bg-crimson"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="发送消息"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric text-white transition-colors hover:bg-[#003cab] disabled:bg-gray-200 disabled:text-gray-400"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </form>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
