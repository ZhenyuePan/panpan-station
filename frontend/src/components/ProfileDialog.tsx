import { useRef, useState } from "react";
import {
  Camera,
  LoaderCircle,
  LogOut,
  RotateCcw,
  Settings2,
} from "lucide-react";
import UserAvatar from "./UserAvatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { User } from "@/types";

// Center-crops and scales any chosen image to a 256x256 JPEG blob so even
// large phone photos upload cleanly under the 512KB server limit.
async function resizeAvatar(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("浏览器不支持图片裁剪");
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, 256, 256);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("图片压缩失败"))),
      "image/jpeg",
      0.88,
    );
  });
}

export default function ProfileDialog({
  open,
  onOpenChange,
  user,
  onUserUpdated,
  onDashboard,
  onLogout,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  user: User;
  onUserUpdated: (u: User, message: string) => void;
  onDashboard: () => void;
  onLogout: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const blob = await resizeAvatar(file);
      const fd = new FormData();
      fd.append("avatar", blob, "avatar.jpg");
      const res = await fetch("/api/me/avatar", {
        method: "POST",
        headers: { "X-Panpan-Request": "1" },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "头像上传失败");
      onUserUpdated(data as User, "头像已更新");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/me/avatar", {
        method: "DELETE",
        headers: { "X-Panpan-Request": "1" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "操作失败");
      onUserUpdated(data as User, "已恢复默认头像");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle className="text-xl text-ink">个人资料</DialogTitle>
          <DialogDescription>更换你的小站头像或管理登录状态</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 py-2">
          <div className="relative">
            <UserAvatar name={user.name} avatar={user.avatar} size="lg" />
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              aria-label="选择新头像"
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#0052d9] text-white shadow-md transition-colors hover:bg-[#003cab] disabled:opacity-50"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="text-center">
            <p className="text-base font-bold text-ink">{user.name}</p>
            <span className="mt-1 inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-[#0052d9]">
              {user.role === "admin" ? "站长 · 管理员" : "社区成员"}
            </span>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />

          <div className="mt-1 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-[#0052d9] text-white hover:bg-[#003cab]"
            >
              <Camera className="h-3.5 w-3.5" />
              上传新头像
            </Button>
            {user.avatar && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void handleReset()}
                className="rounded-lg"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                恢复默认
              </Button>
            )}
          </div>

          {error && (
            <p className="text-xs text-crimson" role="alert">
              {error}
            </p>
          )}
          <p className="text-[11px] text-gray-400">
            支持 JPG / PNG / WebP，自动居中裁剪并压缩
          </p>
        </div>

        <div className="space-y-2 border-t border-gray-100 pt-4">
          {user.role === "admin" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onDashboard();
              }}
              className="w-full rounded-lg border-gray-200 text-ink hover:bg-tide-100"
            >
              <Settings2 className="h-4 w-4 text-[#0052d9]" />
              进入站长工作台
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onOpenChange(false);
              onLogout();
            }}
            className="w-full rounded-lg text-gray-500 hover:bg-red-50 hover:text-crimson"
          >
            <LogOut className="h-4 w-4" />
            退出登录
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
