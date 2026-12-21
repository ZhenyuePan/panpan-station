import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, LoaderCircle, Terminal } from "lucide-react";
import AssistantAvatar from "./AssistantAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { SiteConfig } from "@/types";

export default function LoginDialog({
  open,
  onOpenChange,
  config,
  value,
  onValue,
  onSubmit,
  onUserAuth,
  working,
  error,
  onClearError,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  config: SiteConfig;
  value: string;
  onValue: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onUserAuth: (
    mode: "login" | "register",
    username: string,
    password: string,
  ) => Promise<void>;
  working: boolean;
  error: string;
  onClearError: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!open) {
      setMode("login");
      setPassword("");
      setConfirm("");
      setLocalError("");
    }
  }, [open]);

  const switchMode = (next: "login" | "register") => {
    setMode(next);
    setLocalError("");
    onClearError();
  };

  const handleUserSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError("");
    onClearError();
    if (mode === "register" && password !== confirm) {
      setLocalError("两次输入的密码不一致");
      return;
    }
    await onUserAuth(mode, username.trim(), password);
  };

  const displayError = localError || error;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <div className="dialog-mascot flex justify-center pt-1">
          <AssistantAvatar />
        </div>
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle className="text-2xl text-ink">
            {mode === "login" ? "欢迎来做客" : "创建小站账号"}
          </DialogTitle>
          <DialogDescription>
            {mode === "login"
              ? "登录后即可在社区发帖、评论和点赞。"
              : "只需设置一个昵称和密码，几秒钟就能参与讨论。"}
          </DialogDescription>
        </DialogHeader>

        {/* Clean 2-tab switcher */}
        <div
          className="grid grid-cols-2 rounded-lg bg-gray-100 p-1 text-sm"
          role="tablist"
        >
          {(
            [
              ["login", "登录"],
              ["register", "注册新账号"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => switchMode(id)}
              className={cn(
                "rounded-md py-1.5 font-medium transition-all",
                mode === id
                  ? "bg-white text-ink shadow-sm"
                  : "text-gray-500 hover:text-gray-800",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => void handleUserSubmit(e)}
          className="space-y-3.5"
        >
          <div className="space-y-1.5">
            <Label htmlFor="auth-username">用户名 / 昵称</Label>
            <Input
              id="auth-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="2–20 个字符，支持中英文"
              required
              minLength={2}
              maxLength={20}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="auth-password">密码</Label>
            <Input
              id="auth-password"
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 6 位"
              required
              minLength={6}
              maxLength={72}
            />
          </div>
          {mode === "register" && (
            <div className="space-y-1.5">
              <Label htmlFor="auth-confirm">确认密码</Label>
              <Input
                id="auth-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="再输入一次密码"
                required
                minLength={6}
                maxLength={72}
              />
            </div>
          )}

          {displayError && (
            <p className="text-xs text-crimson" role="alert">
              {displayError}
            </p>
          )}

          <Button
            type="submit"
            disabled={working}
            className="w-full rounded-lg bg-[#0052d9] text-white hover:bg-[#003cab]"
          >
            {working ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {mode === "login" ? "登录小站" : "注册并登录"}
          </Button>
        </form>

        {config.qqEnabled && (
          <a
            className="flex items-center justify-center gap-2 rounded-lg border border-tide-200 bg-tide-100/70 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-tide-100"
            href="/api/auth/qq"
          >
            使用 QQ 登录 <ArrowUpRight className="h-4 w-4" />
          </a>
        )}

        <details className="group rounded-lg border border-gray-200 px-4 py-3">
          <summary className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-500 hover:text-ink">
            <Terminal className="h-3.5 w-3.5 text-[#0052d9]" />
            我是站长，使用密钥进入工作台
          </summary>
          <form onSubmit={onSubmit} className="mt-3 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-key" className="text-xs">
                站长密钥
              </Label>
              <Input
                id="admin-key"
                type="password"
                autoComplete="current-password"
                value={value}
                onChange={(e) => onValue(e.target.value)}
                placeholder="输入服务器生成的站长密钥"
                required
                minLength={24}
              />
            </div>
            <Button
              type="submit"
              disabled={working}
              className="w-full rounded-lg bg-ink text-white hover:bg-[#0052d9]"
            >
              {working ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              进入站长工作台
            </Button>
          </form>
        </details>

        <p className="text-center text-xs text-muted-foreground">
          无需登录，也可以自由阅读文章与向小潘提问。
        </p>
      </DialogContent>
    </Dialog>
  );
}
