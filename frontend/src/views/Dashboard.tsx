import {
  ArrowRight,
  LogOut,
  Pencil,
  Plus,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { date } from "@/types";
import type { Entry, SiteConfig, User } from "@/types";

export default function Dashboard({
  user,
  admin,
  adminError,
  config,
  onLogin,
  onCompose,
  onAgent,
  onLogout,
  onOpen,
  onEdit,
  onRemove,
}: {
  user: User | null;
  admin: { entries: Entry[]; calls: number; tokens: number } | null;
  adminError: string;
  config: SiteConfig;
  onLogin: () => void;
  onCompose: () => void;
  onAgent: () => void;
  onLogout: () => void;
  onOpen: (id: string) => void;
  onEdit: (e: Entry) => void;
  onRemove: (e: Entry) => void;
}) {
  return (
    <main className="relative z-10 mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-24 sm:px-6">
      <p className="p3r-display mb-3 text-[10px] text-electric">
        Just for panpan
      </p>
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">
        欢迎回家，潘潘。
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        写下新的灵感，照看你的互联网小角落。
      </p>

      {user?.role !== "admin" ? (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-lg border border-tide-200 bg-white p-12 text-center shadow-sm">
          <Terminal className="h-9 w-9 text-electric" />
          <h2 className="text-xl font-semibold text-ink">潘潘的专属工作台</h2>
          <p className="text-sm text-muted-foreground">
            站长登录后，可以管理文章、草稿和社区。
          </p>
          <Button
            className="rounded-full bg-electric text-white hover:bg-navy-hover"
            onClick={onLogin}
          >
            站长登录 <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <>
          {adminError && (
            <p className="mt-6 text-sm text-crimson" role="alert">
              {adminError}
            </p>
          )}
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                label: "文章 / 草稿",
                value:
                  admin?.entries.filter(
                    (e) => e.kind === "article" && e.status === "published",
                  ).length ?? "—",
                extra:
                  admin?.entries.filter((e) => e.status === "draft").length ??
                  "—",
              },
              {
                label: "社区帖子",
                value:
                  admin?.entries.filter((e) => e.kind === "thread").length ??
                  "—",
              },
              { label: "Agent 调用", value: admin?.calls ?? "—" },
              {
                label: "累计 Token",
                value: admin?.tokens.toLocaleString() ?? "—",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-tide-200 bg-white p-5 shadow-sm"
              >
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="mt-2 text-3xl font-bold text-ink">
                  {s.value}
                  {"extra" in s && s.extra !== undefined && (
                    <span className="ml-1 text-base font-normal text-muted-foreground">
                      / {s.extra}
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              className="rounded-full bg-electric text-white hover:bg-navy-hover"
              onClick={onCompose}
            >
              <Plus className="h-4 w-4" />
              开始写作
            </Button>
            <Button
              variant="outline"
              className="rounded-full border-tide-300 text-navy hover:bg-tide-100"
              onClick={onAgent}
            >
              <Sparkles className="h-4 w-4" />
              和小潘一起写
            </Button>
            <Button
              variant="ghost"
              className="ml-auto text-muted-foreground hover:text-crimson"
              onClick={onLogout}
            >
              <LogOut className="h-4 w-4" />
              退出登录
            </Button>
          </div>

          <p className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-block h-2 w-2 rounded-full bg-success" />
            DeepSeek：
            {config.agentMode === "deepseek" ? config.model : "待配置 API Key"}
            <span aria-hidden="true">·</span>
            QQ 登录：{config.qqEnabled ? "已配置" : "待域名与应用审核"}
          </p>

          <div className="mt-8 overflow-hidden rounded-lg border border-tide-200 bg-white shadow-sm">
            <div className="border-b border-tide-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">内容管理</h2>
            </div>
            <ul className="divide-y divide-tide-200">
              {admin?.entries.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0 font-normal",
                      e.status === "draft"
                        ? "border-pastel-amber bg-pastel-amber/40 text-ink"
                        : e.kind === "article"
                          ? "border-tide-300 bg-tide-100 text-navy"
                          : "border-pastel-mint bg-pastel-mint/40 text-ink",
                    )}
                  >
                    {e.status === "draft"
                      ? "草稿"
                      : e.kind === "article"
                        ? "文章"
                        : "帖子"}
                  </Badge>
                  <button
                    className="min-w-0 flex-1 truncate text-left text-sm text-ink transition-colors hover:text-electric"
                    onClick={() => onOpen(e.id)}
                  >
                    {e.title}
                  </button>
                  <time
                    className="hidden shrink-0 text-xs text-muted-foreground sm:inline"
                    dateTime={e.updated}
                  >
                    {date(e.updated)}
                  </time>
                  <button
                    className="shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-tide-100 hover:text-electric"
                    aria-label={"编辑 " + e.title}
                    onClick={() => onEdit(e)}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    className="shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-flame/10 hover:text-crimson"
                    aria-label={"移除 " + e.title}
                    onClick={() => onRemove(e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </main>
  );
}
