import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Menu, Search, Settings2, UserRound, X } from "lucide-react";
import MiniBot from "./MiniBot";
import UserAvatar from "./UserAvatar";
import { cn } from "@/lib/utils";
import type { Section, User } from "@/types";

export const navItems: { id: Section; label: string; en: string }[] = [
  { id: "home", label: "首页", en: "THE STATION" },
  { id: "blog", label: "博客", en: "THE LIBRARY" },
  { id: "forum", label: "社区", en: "THE COMMUNITY" },
  { id: "about", label: "关于", en: "BEHIND THE STATION" },
];

export default function Navbar({
  section,
  entryId,
  user,
  overMedia,
  visible = true,
  onNavigate,
  onAssistant,
  onSearch,
  onLogin,
  onProfile,
  onLogout,
}: {
  section: Section;
  entryId: string | null;
  user: User | null;
  overMedia: boolean;
  visible?: boolean;
  onNavigate: (s: Section) => void;
  onAssistant: () => void;
  onSearch: () => void;
  onLogin: () => void;
  onProfile: () => void;
  onLogout: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Home pages inside an inner scroll container, so window.scrollY stays 0;
    // capture phase catches that container's scroll to solidify the navbar.
    const onScroll = (e: Event) => {
      const t = e.target;
      const y =
        !t || t === document || t === window
          ? window.scrollY
          : ((t as Element).scrollTop ?? 0);
      setScrolled(y > 10);
    };
    onScroll(new Event("scroll"));
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => setOpen(false), [section, entryId]);

  const mobileAssistant = section !== "home" || !!entryId;
  const solid = scrolled || !overMedia || open;
  const dark = solid || section === "home";
  const go = (s: Section) => {
    setOpen(false);
    onNavigate(s);
  };

  if (!visible) return null;

  return (
    <header
      className={cn(
        "station-nav fixed inset-x-0 top-0 z-[1000] transition-all duration-300",
        solid
          ? "border-b border-tide-200 bg-[#f3f7fc]/95 backdrop-blur-md"
          : "border-b border-transparent bg-gradient-to-b " +
              (dark ? "from-white/95 via-white/65" : "from-navy/60"),
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          className="flex items-center gap-2"
          onClick={() => go("home")}
          aria-label="返回首页"
        >
          <img
            src="/panpan-avatar.jpg"
            alt=""
            width={34}
            height={34}
            className={cn(
              "h-[34px] w-[34px] rounded-full border border-white/40 object-cover",
              (mobileAssistant || user) && "hidden sm:block",
            )}
          />
          <span
            className={cn(
              "text-lg font-bold tracking-tight transition-colors sm:text-xl",
              dark ? "p3r-brand-solid" : "text-white",
            )}
          >
            潘潘的小站
          </span>
        </button>

        <nav className="hidden items-center gap-1 md:flex" aria-label="主导航">
          {navItems.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              aria-current={section === n.id && !entryId ? "page" : undefined}
              className={cn(
                "px-3 py-2 text-sm font-semibold tracking-wide transition-colors duration-200",
                solid ? "rounded-md" : "rounded-none",
                dark
                  ? solid
                    ? "text-ink/80 hover:bg-tide-100 hover:text-[#0089db]"
                    : "text-ink hover:text-[#0089db]"
                  : "text-white/90 hover:bg-white/15 hover:text-white",
                section === n.id &&
                  !entryId &&
                  (dark
                    ? solid
                      ? "bg-tide-100 text-[#0052d9]"
                      : "border-b-2 border-[#0089db] text-ink"
                    : "bg-white/20 text-white"),
              )}
            >
              {n.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-0 sm:gap-1.5">
          {mobileAssistant && (
            <button
              className="flex items-center justify-center md:hidden"
              aria-label="打开小潘助手"
              onClick={() => {
                setOpen(false);
                onAssistant();
              }}
            >
              <MiniBot />
            </button>
          )}
          <button
            className={cn(
              "flex items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors",
              dark
                ? "text-gray-600 hover:bg-tide-100 hover:text-electric"
                : "text-white/85 hover:bg-white/15",
            )}
            onClick={onSearch}
            aria-label="搜索小站（⌘K）"
          >
            <Search className="h-[18px] w-[18px]" />
            <kbd
              className={cn(
                "hidden rounded border px-1.5 py-0.5 font-sans text-[11px] lg:inline",
                dark ? "border-tide-300 text-gray-500" : "border-white/40",
              )}
            >
              ⌘K
            </kbd>
          </button>
          {user ? (
            <div className="flex items-center sm:ml-1 sm:gap-1.5">
              <button
                type="button"
                onClick={onProfile}
                aria-label="打开个人资料与头像设置"
                className={cn(
                  "flex items-center gap-2 rounded-full border py-1 pl-1 pr-1 sm:pr-3 text-xs font-medium transition-colors",
                  dark
                    ? "border-gray-200 bg-white/95 text-ink hover:border-[#0052d9]"
                    : "border-white/30 bg-white/15 text-white hover:bg-white/25",
                )}
              >
                <UserAvatar name={user.name} avatar={user.avatar} size="xs" />
                <span className="hidden max-w-[96px] truncate sm:inline">
                  {user.name}
                </span>
              </button>
              {user.role === "admin" ? (
                <button
                  type="button"
                  onClick={() => go("dashboard")}
                  title="进入站长工作台"
                  aria-label="进入站长工作台"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white transition-colors hover:bg-[#0052d9]"
                >
                  <Settings2 className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onLogout}
                  title="退出登录"
                  aria-label="退出登录"
                  className={cn(
                    "flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors",
                    dark
                      ? "text-gray-600 hover:bg-gray-100 hover:text-ink"
                      : "text-white/85 hover:bg-white/15 hover:text-white",
                  )}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">退出</span>
                </button>
              )}
            </div>
          ) : (
            <button
              className="flex items-center gap-1.5 rounded-full bg-ink px-2 sm:px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#0052d9]"
              onClick={onLogin}
            >
              <UserRound className="hidden h-4 w-4 sm:block" />
              登录
            </button>
          )}
          <button
            className={cn(
              "rounded-md p-2 transition-colors md:hidden",
              dark ? "text-gray-700 hover:bg-tide-100" : "text-white",
            )}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "关闭主菜单" : "打开主菜单"}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden border-t border-tide-200 bg-white/95 backdrop-blur-md md:hidden"
          >
            <nav className="space-y-1 px-4 py-3" aria-label="移动端导航">
              {navItems.map((n) => (
                <button
                  key={n.id}
                  onClick={() => go(n.id)}
                  className="block w-full rounded-md px-3 py-2.5 text-left text-base font-medium text-gray-700 transition-colors hover:bg-tide-100 hover:text-electric"
                >
                  {n.label}
                  <span className="ml-2 text-[10px] uppercase tracking-widest text-gray-400">
                    {n.en}
                  </span>
                </button>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
