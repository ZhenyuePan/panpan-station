import { useState } from "react";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  FileText,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Shield,
  Sparkles,
  Terminal,
  Trash2,
  Users,
} from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { date } from "@/types";
import type { AdminData, AdminUser, Entry, SiteConfig, User } from "@/types";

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
  onToggleBan,
  onTestEmail,
  working,
}: {
  user: User | null;
  admin: AdminData | null;
  adminError: string;
  config: SiteConfig;
  onLogin: () => void;
  onCompose: () => void;
  onAgent: () => void;
  onLogout: () => void;
  onOpen: (id: string) => void;
  onEdit: (e: Entry) => void;
  onRemove: (e: Entry) => void;
  onToggleBan: (u: AdminUser) => void;
  onTestEmail: () => void;
  working: boolean;
}) {
  const [tab, setTab] = useState<"content" | "users">("content");

  const users = admin?.users ?? [];
  const bannedCount = users.filter((u) => u.banned).length;

  return (
    <main className="dashboard relative z-10 mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-24 sm:px-6">
      <p className="p3r-display mb-3 text-[10px] text-[#0052d9]">
        Just for panpan
      </p>
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">
        欢迎回来，{user?.name || "站长"}。
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        写下新的灵感，管理用户与社区秩序，照看你的互联网小角落。
      </p>

      {user?.role !== "admin" ? (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
          <Terminal className="h-9 w-9 text-[#0052d9]" />
          <h2 className="text-xl font-semibold text-ink">站长专属工作台</h2>
          <p className="text-sm text-muted-foreground">
            站长登录后，可以管理文章、草稿、社区帖子与注册用户。
          </p>
          <Button
            className="rounded-lg bg-[#0052d9] text-white hover:bg-[#003cab]"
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

          {/* Metrics Grid */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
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
              {
                label: "注册用户",
                value: admin?.members ?? "—",
              },
              {
                label: "累计访问",
                value: admin?.visits.toLocaleString("zh-CN") ?? "—",
              },
              {
                label: "AI 调用 / Token",
                value: admin?.calls ?? "—",
                extra: admin ? admin.tokens.toLocaleString("zh-CN") : "—",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
              >
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="mt-2 text-2xl font-bold text-ink">
                  {s.value}
                  {"extra" in s && s.extra !== undefined && (
                    <span className="ml-1 text-sm font-normal text-gray-400">
                      / {s.extra}
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>

          {/* Quick Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              className="rounded-lg bg-[#0052d9] text-white hover:bg-[#003cab]"
              onClick={onCompose}
            >
              <Plus className="h-4 w-4" />
              开始写作
            </Button>
            {config.agentMode === "deepseek" && (
              <Button
                variant="outline"
                className="rounded-lg border-gray-200 text-ink hover:bg-tide-100"
                onClick={onAgent}
              >
                <Sparkles className="h-4 w-4 text-[#0052d9]" />
                和小潘一起写
              </Button>
            )}
            <Button
              variant="outline"
              disabled={working}
              className="rounded-lg border-gray-200 text-ink hover:bg-tide-100"
              onClick={onTestEmail}
            >
              <Mail className="h-4 w-4 text-[#0052d9]" />
              发送测试邮件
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

          {/* Service Health & Notification Status */}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-gray-200/80 bg-gray-50/70 px-4 py-2.5 text-xs text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  config.agentMode === "deepseek"
                    ? "bg-emerald-500"
                    : "bg-amber-400",
                )}
              />
              DeepSeek：
              {config.agentMode === "deepseek"
                ? config.model
                : "待配置 API Key"}
            </span>
            <span className="text-gray-300" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  admin?.smtpConfigured ? "bg-emerald-500" : "bg-amber-400",
                )}
              />
              邮件提醒（{admin?.notifyEmail || "664945264@qq.com"}）：
              {admin?.smtpConfigured
                ? "已就绪（新帖 / 新用户自动发信）"
                : "待在服务器 .env 填写 SMTP_USER 与 QQ 邮箱授权码 SMTP_PASS"}
            </span>
          </div>

          {/* 2-Tab Management Panel */}
          <div className="mt-8 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-1 border-b border-gray-200 bg-gray-50/60 px-4 pt-3">
              <button
                type="button"
                onClick={() => setTab("content")}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
                  tab === "content"
                    ? "border-[#0052d9] text-[#0052d9]"
                    : "border-transparent text-gray-500 hover:text-ink",
                )}
              >
                <FileText className="h-4 w-4" />
                内容管理
                <span className="rounded-full bg-gray-200/70 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                  {admin?.entries.length ?? 0}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab("users")}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
                  tab === "users"
                    ? "border-[#0052d9] text-[#0052d9]"
                    : "border-transparent text-gray-500 hover:text-ink",
                )}
              >
                <Users className="h-4 w-4" />
                用户管理
                <span className="rounded-full bg-gray-200/70 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                  {users.length}
                </span>
                {bannedCount > 0 && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-crimson">
                    {bannedCount} 已封禁
                  </span>
                )}
              </button>
            </div>

            {tab === "content" ? (
              <ul className="divide-y divide-gray-100">
                {admin?.entries.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                    <Badge
                      variant="outline"
                      className={cn(
                        "shrink-0 font-normal",
                        e.status === "draft"
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : e.kind === "article"
                            ? "border-blue-200 bg-blue-50 text-[#0052d9]"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700",
                      )}
                    >
                      {e.status === "draft"
                        ? "草稿"
                        : e.kind === "article"
                          ? "文章"
                          : "帖子"}
                    </Badge>
                    <button
                      className="min-w-0 flex-1 truncate text-left text-sm text-ink transition-colors hover:text-[#0052d9]"
                      onClick={() => onOpen(e.id)}
                    >
                      {e.title}
                    </button>
                    <span className="hidden shrink-0 text-xs text-gray-400 md:inline">
                      {e.author}
                    </span>
                    <time
                      className="hidden shrink-0 text-xs text-muted-foreground sm:inline"
                      dateTime={e.updated}
                    >
                      {date(e.updated)}
                    </time>
                    <button
                      className="shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-blue-50 hover:text-[#0052d9]"
                      aria-label={"编辑 " + e.title}
                      onClick={() => onEdit(e)}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-red-50 hover:text-crimson"
                      aria-label={"移除 " + e.title}
                      onClick={() => onRemove(e)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="divide-y divide-gray-100">
                {users.map((u) => (
                  <li
                    key={u.id}
                    className="flex flex-wrap items-center gap-3 px-5 py-3.5"
                  >
                    <UserAvatar name={u.name} avatar={u.avatar} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-ink">
                          {u.name}
                        </span>
                        {u.role === "admin" ? (
                          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#0052d9]">
                            <Shield className="h-3 w-3" />
                            站长
                          </span>
                        ) : (
                          <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                            成员
                          </span>
                        )}
                        {u.banned && (
                          <span className="rounded bg-red-50 px-2 py-0.5 text-[11px] font-medium text-crimson">
                            已封禁
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-gray-400">
                        ID: {u.id} · 发帖 {u.entryCount} · 回复 {u.replyCount}
                        {u.created && ` · 注册于 ${date(u.created)}`}
                      </p>
                    </div>

                    {u.role === "admin" ? (
                      <span className="text-xs text-gray-400">管理员</span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant={u.banned ? "outline" : "ghost"}
                        disabled={working}
                        onClick={() => onToggleBan(u)}
                        className={cn(
                          "rounded-lg text-xs",
                          u.banned
                            ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            : "text-crimson hover:bg-red-50 hover:text-crimson",
                        )}
                      >
                        {u.banned ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            解封
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" />
                            封号
                          </>
                        )}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </main>
  );
}
