import { useLayoutEffect, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Menu,
  Moon,
  Search,
  Settings2,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import AssistantAvatar from "./AssistantAvatar";
import UserAvatar from "./UserAvatar";
import { cn } from "@/lib/utils";
import { follow, sectionUrl } from "@/lib/routes";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Section, User } from "@/types";

const searchShortcut = /Mac|iPhone|iPad/.test(navigator.platform)
  ? "⌘ K"
  : "Ctrl K";
export const navItems: { id: Section; label: string; en: string }[] = [
  { id: "home", label: "首页", en: "Home" },
  { id: "blog", label: "博客", en: "Journal" },
  { id: "forum", label: "社区", en: "Community" },
  { id: "about", label: "关于", en: "About" },
];

function ThemeSwitch() {
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const [choice, setChoice] = useState(() => {
    try {
      return localStorage.getItem("panpan:theme");
    } catch {
      return null;
    }
  });
  const dark = choice ? choice === "dark" : systemDark;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#0e1827" : "#f2f6fc");
  }, [dark]);
  function toggle() {
    const next = dark ? "light" : "dark";
    setChoice(next);
    try {
      localStorage.setItem("panpan:theme", next);
    } catch {
      /* Use the current tab. */
    }
  }
  const label = dark ? "切换到浅色模式" : "切换到深色模式";
  return (
    <button
      className="nav-icon"
      onClick={toggle}
      title={label}
      aria-label={label}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}

type Props = {
  section: Section;
  entryId: string | null;
  user: User | null;
  overMedia: boolean;
  visible: boolean;
  onNavigate: (s: Section) => void;
  onAssistant: () => void;
  onSearch: () => void;
  onLogin: () => void;
  onProfile: () => void;
};

export default function Navbar({
  section,
  entryId,
  user,
  overMedia,
  visible,
  onNavigate,
  onAssistant,
  onSearch,
  onLogin,
  onProfile,
}: Props) {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 12);
  const [open, setOpen] = useState(false);
  const desktop = useMediaQuery("(min-width: 768px)");
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [section, entryId, desktop]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const go = (s: Section) => {
    setOpen(false);
    onNavigate(s);
  };
  const links = navItems.map(({ id, label, en }) => (
    <a
      key={id}
      href={sectionUrl(id)}
      aria-current={
        section === id || (section === "life" && id === "about")
          ? entryId
            ? "location"
            : "page"
          : undefined
      }
      onClick={(e) => follow(e, () => go(id))}
    >
      {label}
      <span>{en}</span>
    </a>
  ));
  return (
    <header
      ref={header}
      hidden={!visible}
      className={cn(
        "station-nav",
        !scrolled &&
          overMedia &&
          !open &&
          (section === "home" ? "over-dive" : "over-art"),
      )}
    >
      <div className="nav-inner">
        <a
          className="station-wordmark"
          href="/"
          onClick={(e) => follow(e, () => go("home"))}
          aria-label="潘潘的小站，返回首页"
        >
          <img src="/panpan-avatar.jpg" width="36" height="36" alt="" />
          <span>
            潘潘的小站<b>.</b>
          </span>
        </a>
        <nav className="nav-links" aria-label="主导航">
          {links}
        </nav>
        <div className="nav-actions">
          {(section !== "home" || entryId || scrolled) && (
            <button
              className="nav-assistant"
              aria-label="打开小潘助手"
              onClick={() => {
                setOpen(false);
                onAssistant();
              }}
            >
              <AssistantAvatar />
            </button>
          )}
          <button
            className="nav-icon nav-search"
            aria-label={"搜索小站 " + searchShortcut}
            aria-keyshortcuts="Control+k Meta+k"
            onClick={() => {
              setOpen(false);
              onSearch();
            }}
          >
            <Search />
            <kbd>{searchShortcut}</kbd>
          </button>
          <ThemeSwitch />
          {user ? (
            <>
              {user.role === "admin" && (
                <button
                  className="nav-icon nav-admin"
                  onClick={() => go("dashboard")}
                  aria-label="进入站长工作台"
                >
                  <Settings2 />
                </button>
              )}
              <button
                className="nav-account"
                onClick={() => {
                  setOpen(false);
                  onProfile();
                }}
                aria-label="打开个人资料与头像设置"
              >
                <UserAvatar name={user.name} avatar={user.avatar} size="sm" />
                <span>{user.name}</span>
              </button>
            </>
          ) : (
            <button
              className="nav-login"
              onClick={() => {
                setOpen(false);
                onLogin();
              }}
            >
              <UserRound size={16} />
              登录
            </button>
          )}
          <button
            className="nav-icon nav-toggle"
            ref={trigger}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "关闭主菜单" : "打开主菜单"}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="nav-mobile" aria-label="移动端导航" id="mobile-nav">
          {links}
          {user?.role === "admin" && (
            <button onClick={() => go("dashboard")}>
              站长工作台
              <Settings2 size={16} />
            </button>
          )}
          <a
            href="https://github.com/ZhenyuePan"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
            <ArrowUpRight size={17} />
          </a>
        </nav>
      )}
    </header>
  );
}
