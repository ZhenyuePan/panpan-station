import { Check, LoaderCircle, Sparkles, X } from "lucide-react";
import Markdown from "./Markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Draft } from "@/types";

export default function EditorDialog({
  draft,
  onChange,
  onClose,
  onSave,
  onOpen,
  onAgent,
  working,
  error,
  preview,
  onPreview,
  savedLocal,
  dirty,
  canAssist,
}: {
  draft: Draft | null;
  onChange: (d: Draft) => void;
  onClose: () => void;
  onSave: (status: string) => void;
  onOpen: (id: string) => void;
  onAgent: () => void;
  working: boolean;
  error: string;
  preview: boolean;
  onPreview: () => void;
  savedLocal: boolean;
  dirty: boolean;
  canAssist: boolean;
}) {
  return (
    <Dialog open={!!draft} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        hideClose
        className="flex h-[92svh] w-[96vw] max-w-4xl flex-col gap-0 overflow-hidden p-0"
      >
        {draft && (
          <>
            <header className="flex flex-wrap items-center gap-3 border-b border-tide-200 px-5 py-3">
              <div className="min-w-0">
                <DialogTitle className="text-base text-ink">
                  {draft.id
                    ? "编辑内容"
                    : draft.kind === "article"
                      ? "写一篇新文章"
                      : "发个帖子"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {draft.kind === "article"
                    ? "来自潘潘的灵感书架"
                    : "来自小站社区"}
                </DialogDescription>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {!dirty ? (
                    ""
                  ) : savedLocal ? (
                    <>
                      <Check className="h-3 w-3 text-success" />
                      已暂存本机
                    </>
                  ) : (
                    "编辑中…"
                  )}
                </span>
                <Button variant="outline" size="sm" onClick={onPreview}>
                  {preview ? "继续编辑" : "预览"}
                </Button>
                {draft.kind === "article" && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={working}
                    onClick={() => onSave("draft")}
                  >
                    保存草稿
                  </Button>
                )}
                <Button
                  size="sm"
                  disabled={working}
                  className="rounded-full bg-electric text-white hover:bg-navy-hover"
                  onClick={() => onSave("published")}
                >
                  {working && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  发布
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="关闭编辑器"
                  onClick={onClose}
                  disabled={working}
                >
                  <X size={18} />
                </Button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8">
              <Input
                aria-label="内容标题"
                placeholder="给这个想法起个名字…"
                disabled={working}
                value={draft.title}
                maxLength={120}
                onChange={(e) => onChange({ ...draft, title: e.target.value })}
                className="mb-4 border-0 border-b border-tide-200 px-0 text-2xl font-bold text-ink shadow-none focus-visible:ring-0"
              />
              <div className="mb-5 flex items-center gap-3">
                <Label htmlFor="entry-tags" className="shrink-0 text-xs">
                  标签
                </Label>
                <Input
                  id="entry-tags"
                  placeholder="用逗号分隔，例如 AI Infra,学习笔记"
                  disabled={working}
                  value={draft.tags}
                  maxLength={180}
                  onChange={(e) => onChange({ ...draft, tags: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              {error && (
                <p className="mb-4 text-sm text-crimson" role="alert">
                  {error}
                </p>
              )}
              {preview ? (
                <Markdown
                  text={draft.body || "预览会出现在这里。"}
                  onEntry={onOpen}
                />
              ) : (
                <textarea
                  aria-label="Markdown 正文"
                  placeholder={
                    "从这里开始…\n\n支持 Markdown、代码块、列表和图片链接。"
                  }
                  disabled={working}
                  value={draft.body}
                  onChange={(e) => onChange({ ...draft, body: e.target.value })}
                  className="min-h-[46svh] w-full resize-y rounded-md border border-tide-200 bg-paper-cool/50 p-4 font-mono text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-gray-400 focus:border-water"
                />
              )}
            </div>

            <footer className="flex flex-wrap items-center gap-3 border-t border-tide-200 px-5 py-3 text-xs text-muted-foreground">
              <span className="p3r-display text-[9px]">Markdown enabled</span>
              <span>{draft.body.length} 字符</span>
              {canAssist && (
                <button
                  disabled={working}
                  className={cn(
                    "ml-auto flex items-center gap-1.5 text-electric transition-colors hover:text-navy-hover",
                  )}
                  onClick={onAgent}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  找小潘一起写
                </button>
              )}
            </footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
