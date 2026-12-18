import { cn } from "@/lib/utils";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import { Check } from "lucide-react";
import { api } from "./types";
import type {
  AdminData,
  AdminUser,
  Draft,
  Entry,
  Reply,
  Section,
  SiteConfig,
  SiteStats,
  User,
} from "./types";
import HomeView from "./views/Home";
import Navbar, { navItems } from "./components/Navbar";
import Footer from "./components/Footer";
import MiniBot from "./components/MiniBot";
import FrameLines from "./components/p3r/FrameLines";
import PageBackdrop from "./components/PageBackdrop";
import { useReducedMotion } from "./hooks/useMediaQuery";
import { useOnceOpened } from "./hooks/useOnceOpened";

const Blog = lazy(() => import("./views/Blog"));
const Forum = lazy(() => import("./views/Forum"));
const EntryDetail = lazy(() => import("./views/EntryDetail"));
const About = lazy(() => import("./views/About"));
const Life = lazy(() => import("./views/Life"));
const Dashboard = lazy(() => import("./views/Dashboard"));
const AgentSheet = lazy(() => import("./components/AgentSheet"));
const CommandPalette = lazy(() => import("./components/CommandPalette"));
const LoginDialog = lazy(() => import("./components/LoginDialog"));
const ProfileDialog = lazy(() => import("./components/ProfileDialog"));
const EditorDialog = lazy(() => import("./components/EditorDialog"));

type ChatMessage = { role: "user" | "assistant"; content: string };

const SECTIONS: Section[] = [
  "home",
  "blog",
  "forum",
  "about",
  "life",
  "dashboard",
];
const pathSection = (): Section => {
  const raw = location.pathname.slice(1);
  if (raw === "projects") return "blog";
  const id = raw as Section;
  return SECTIONS.includes(id) ? id : "home";
};
const blank = (kind: "article" | "thread"): Draft => ({
  kind,
  title: "",
  body: "",
  tags: kind === "thread" ? "闲聊" : "",
  status: "draft",
});

export default function App() {
  const [section, setSection] = useState<Section>(pathSection);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [threads, setThreads] = useState<Entry[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<SiteConfig>({
    qqEnabled: false,
    agentMode: "local",
    model: "",
  });
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [entryId, setEntryId] = useState<string | null>(
    new URLSearchParams(location.search).get("entry"),
  );
  const [detail, setDetail] = useState<{
    entry: Entry;
    replies: Reply[];
  } | null>(null);
  const [detailError, setDetailError] = useState("");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [login, setLogin] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loginKey, setLoginKey] = useState("");
  const [loginError, setLoginError] = useState("");
  const [working, setWorking] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [agentStatus, setAgentStatus] = useState("");
  const [chatError, setChatError] = useState("");
  const [toolNames, setToolNames] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editorError, setEditorError] = useState("");
  const [preview, setPreview] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [admin, setAdmin] = useState<AdminData | null>(null);
  const [adminError, setAdminError] = useState("");
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [toast, setToast] = useState("");
  const reduced = useReducedMotion();
  const [homeMode, setHomeMode] = useState<"welcome" | "dive" | "loop">(() =>
    new URLSearchParams(location.search).get("skip_intro") === "true"
      ? "loop"
      : "welcome",
  );
  const [homeRevealed, setHomeRevealed] = useState(false);
  const chatController = useRef<AbortController | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const chatMounted = useOnceOpened(chatOpen);
  const searchMounted = useOnceOpened(searchOpen);
  const loginMounted = useOnceOpened(login);
  const profileMounted = useOnceOpened(profileOpen);
  const editorMounted = useOnceOpened(!!draft);

  const refresh = useCallback(async () => {
    setLoadError("");
    try {
      const [a, t, u, c] = await Promise.all([
        api<Entry[]>("/articles"),
        api<Entry[]>("/threads"),
        api<User | null>("/me"),
        api<SiteConfig>("/config"),
      ]);
      setEntries(a);
      setThreads(t);
      setUser(u);
      setConfig(c);
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const getDetail = useCallback(async (id: string) => {
    try {
      setDetail(
        await api<{ entry: Entry; replies: Reply[] }>(
          "/entries/" + encodeURIComponent(id),
        ),
      );
    } catch (e) {
      setDetailError((e as Error).message);
    }
  }, []);

  const navigate = useCallback((s: Section) => {
    if (
      s === "home" &&
      location.pathname === "/" &&
      !new URLSearchParams(location.search).has("entry")
    ) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (s === "home") setHomeMode("dive");
    setSection(s);
    setEntryId(null);
    setDetail(null);
    setDetailError("");
    setQuery("");
    setTag("");
    history.pushState(null, "", s === "home" ? "/" : "/" + s);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const openEntry = useCallback(
    (id: string) => {
      setEntryId(id);
      setDetail(null);
      setDetailError("");
      setReply("");
      setReplyError("");
      setSearchOpen(false);
      history.pushState(null, "", "/?entry=" + encodeURIComponent(id));
      window.scrollTo({ top: 0, behavior: "instant" });
      void getDetail(id);
    },
    [getDetail],
  );

  const refreshAdmin = useCallback(async () => {
    setAdminError("");
    try {
      setAdmin(await api<AdminData>("/admin"));
    } catch (e) {
      setAdminError((e as Error).message);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await api<SiteStats>("/stats"));
    } catch {
      /* non-fatal */
    }
  }, []);

  useEffect(() => {
    void refresh();
    const visitedKey = "panpan-visited";
    if (!sessionStorage.getItem(visitedKey)) {
      sessionStorage.setItem(visitedKey, "1");
      api<SiteStats>("/visit", { method: "POST", body: "{}" })
        .then(setStats)
        .catch(() => void refreshStats());
    } else {
      void refreshStats();
    }
    return () => chatController.current?.abort();
  }, [refresh, refreshStats]);

  useEffect(() => {
    if (entryId) void getDetail(entryId);
    // Deep link on first paint only; later opens fetch in openEntry/popstate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (section === "dashboard" && user?.role === "admin") void refreshAdmin();
  }, [section, user, refreshAdmin]);

  useEffect(() => {
    const pop = () => {
      const id = new URLSearchParams(location.search).get("entry");
      setHomeMode(
        new URLSearchParams(location.search).get("skip_intro") === "true"
          ? "loop"
          : "dive",
      );
      setSection(pathSection());
      setEntryId(id);
      setDetail(null);
      setDetailError("");
      if (id) void getDetail(id);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      history.scrollRestoration = restoration;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  }, [reduced]);

  useEffect(() => {
    document.documentElement.dataset.view =
      section === "home" && !entryId ? "home" : "page";
  }, [section, entryId]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!draft) return;
    setSavedLocal(false);
    const timer = setTimeout(() => {
      try {
        localStorage.setItem("panpan-draft", JSON.stringify(draft));
        setSavedLocal(true);
      } catch {
        setSavedLocal(false);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (e.key !== "Escape") return;
      if (login || searchOpen || draft || chatOpen) return;
      if (entryId) navigate(detail?.entry.kind === "thread" ? "forum" : "blog");
      else if (section !== "home") navigate("home");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [navigate, login, searchOpen, draft, chatOpen, entryId, detail, section]);

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [section, entryId]);

  useEffect(() => {
    const label = detail?.entry.title
      ? detail.entry.title
      : section === "home"
        ? "一起折腾点有意思的"
        : section === "dashboard"
          ? "站长工作台"
          : section === "life"
            ? "人生档案"
            : navItems.find((n) => n.id === section)?.label || "潘潘的小站";
    document.title = label + " · 潘潘的小站";
  }, [section, detail]);

  function startDraft(kind: "article" | "thread", existing?: Entry) {
    if (!user) {
      setLogin(true);
      return;
    }
    setEditorError("");
    setPreview(false);
    if (existing) {
      setDraft({
        id: existing.id,
        kind: existing.kind,
        title: existing.title,
        body: existing.body,
        tags: existing.tags,
        status: existing.status,
      });
      return;
    }
    try {
      const saved = JSON.parse(
        localStorage.getItem("panpan-draft") || "null",
      ) as Draft | null;
      if (saved && saved.kind === kind && !saved.id) {
        setDraft(saved);
        return;
      }
    } catch {
      /* invalid local draft */
    }
    setDraft(blank(kind));
  }

  async function saveDraft(status: string) {
    if (!draft || working) return;
    setWorking(true);
    setEditorError("");
    try {
      const { id, ...body } = draft;
      const e = await api<Entry>(id ? "/entries/" + id : "/entries", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify({ ...body, status }),
      });
      setDraft(null);
      localStorage.removeItem("panpan-draft");
      setToast(
        status === "published"
          ? "已发布，新的灵感上线了！"
          : "草稿已保存到服务器",
      );
      await refresh();
      if (user?.role === "admin") void refreshAdmin();
      if (status === "published") openEntry(e.id);
      else navigate("dashboard");
    } catch (e) {
      setEditorError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setWorking(true);
    setLoginError("");
    try {
      const u = await api<User>("/auth/admin", {
        method: "POST",
        body: JSON.stringify({ key: loginKey }),
      });
      setUser(u);
      setLogin(false);
      setLoginKey("");
      setToast("欢迎回家，潘潘");
    } catch (e) {
      setLoginError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function userAuth(
    mode: "login" | "register",
    username: string,
    password: string,
  ) {
    setWorking(true);
    setLoginError("");
    try {
      const u = await api<User>(
        mode === "register" ? "/auth/register" : "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ username, password }),
        },
      );
      setUser(u);
      setLogin(false);
      setToast(
        mode === "register" ? `欢迎加入小站，${u.name}` : `欢迎回来，${u.name}`,
      );
      if (mode === "register") void refreshStats();
    } catch (e) {
      setLoginError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      setAdmin(null);
      setToast("已退出登录");
    } catch (e) {
      setToast((e as Error).message);
    }
  }

  async function submitReply(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      setLogin(true);
      return;
    }
    if (!entryId) return;
    setWorking(true);
    setReplyError("");
    try {
      await api("/entries/" + entryId + "/replies", {
        method: "POST",
        body: JSON.stringify({ body: reply }),
      });
      setReply("");
      await getDetail(entryId);
      void refresh();
    } catch (e) {
      setReplyError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function toggleLike() {
    if (!user) {
      setLogin(true);
      return;
    }
    if (!entryId || working) return;
    setWorking(true);
    try {
      await api("/entries/" + entryId + "/like", {
        method: "POST",
        body: "{}",
      });
      await getDetail(entryId);
      void refresh();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function removeEntry(e: Entry) {
    if (!confirm("将「" + e.title + "」移出站点？数据会保留在数据库中。"))
      return;
    try {
      await api("/entries/" + e.id, { method: "DELETE" });
      await refreshAdmin();
      await refresh();
      setToast("内容已移出站点");
    } catch (e) {
      setToast((e as Error).message);
    }
  }

  async function toggleBan(target: AdminUser) {
    const nextBanned = !target.banned;
    const prompt = nextBanned
      ? `确定要封禁用户「${target.name}」吗？封禁后将立刻踢下线且无法再登录。`
      : `确定要解封用户「${target.name}」吗？`;
    if (!confirm(prompt)) return;
    setWorking(true);
    try {
      await api("/admin/users/" + encodeURIComponent(target.id) + "/ban", {
        method: "POST",
        body: JSON.stringify({ banned: nextBanned }),
      });
      await refreshAdmin();
      setToast(
        nextBanned ? `已封禁「${target.name}」` : `已解封「${target.name}」`,
      );
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function sendTestEmail() {
    setWorking(true);
    try {
      const res = await api<{ ok: boolean; to: string }>("/admin/test-email", {
        method: "POST",
        body: "{}",
      });
      setToast(`测试邮件已发送到 ${res.to}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function sendChat(text = chatInput) {
    if (!text.trim() || thinking) return;
    setChatOpen(true);
    setChatInput("");
    setChatError("");
    setToolNames([]);
    const next: ChatMessage[] = [
      ...messages,
      { role: "user", content: text.trim() },
    ];
    setMessages(next);
    setThinking(true);
    setAgentStatus("小潘正在接收你的消息…");
    const controller = new AbortController();
    chatController.current = controller;
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Panpan-Request": "1",
        },
        body: JSON.stringify({
          messages: next.slice(-10),
          entryId: detail?.entry.id || "",
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "暂时连不上小潘");
      }
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary;
        while ((boundary = buffer.indexOf("\n\n")) >= 0) {
          const packet = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const event = packet
            .split("\n")
            .find((l) => l.startsWith("event:"))
            ?.slice(6)
            .trim();
          const line = packet.split("\n").find((l) => l.startsWith("data:"));
          if (!line) continue;
          const data = JSON.parse(line.slice(5));
          if (event === "status") setAgentStatus(data.message);
          if (event === "tool") {
            const label: Record<string, string> = {
              search_content: "检索站内内容",
              read_content: "阅读文章",
              navigate: "前往工作室区域",
              draft_article: "整理博客草稿",
            };
            setToolNames((old) => [...old, label[data.name] || data.name]);
            setAgentStatus(label[data.name] || "正在处理…");
          }
          if (event === "action") {
            if (data.type === "navigate") {
              const target = data.target === "projects" ? "blog" : data.target;
              if (["blog", "forum", "about"].includes(target)) navigate(target);
            }
            if (data.type === "draft" && user?.role === "admin") {
              setDraft({
                kind: "article",
                title: data.title,
                body: data.body,
                tags: data.tags,
                status: "draft",
              });
              setToast("小潘已准备好草稿，等你检查");
            }
          }
          if (event === "answer")
            setMessages((old) => [
              ...old,
              { role: "assistant", content: data.text },
            ]);
          if (event === "error") throw new Error(data.message);
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setChatError((e as Error).message);
    } finally {
      setThinking(false);
      setAgentStatus("");
      chatController.current = null;
    }
  }

  const openChat = (prompt = "") => {
    setChatOpen(true);
    if (prompt) setChatInput(prompt);
  };

  const resetChat = () => {
    chatController.current?.abort();
    setMessages([]);
    setToolNames([]);
    setChatError("");
    setAgentStatus("");
  };

  const overMedia =
    !entryId &&
    (section === "home" || section === "about" || section === "life");

  return (
    <div className="relative flex min-h-screen flex-col">
      {!entryId && (section === "about" || section === "life") && (
        <FrameLines />
      )}
      <Navbar
        section={section}
        entryId={entryId}
        user={user}
        overMedia={overMedia}
        visible={!!entryId || section !== "home" || homeRevealed}
        onNavigate={navigate}
        onAssistant={() => openChat()}
        onSearch={() => setSearchOpen(true)}
        onLogin={() => setLogin(true)}
        onProfile={() => setProfileOpen(true)}
        onLogout={() => void logout()}
      />

      <div ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        <Suspense
          fallback={
            <>
              <PageBackdrop />
              <p className="relative z-10 flex min-h-screen items-center justify-center text-sm text-ink/60">
                正在打开…
              </p>
            </>
          }
        >
          {entryId ? (
            <EntryDetail
              detail={detail}
              detailError={detailError}
              siblings={detail?.entry.kind === "thread" ? threads : entries}
              user={user}
              working={working}
              reply={reply}
              replyError={replyError}
              onReply={setReply}
              onSubmitReply={submitReply}
              onLike={() => void toggleLike()}
              onChat={openChat}
              onEdit={() =>
                detail && startDraft(detail.entry.kind, detail.entry)
              }
              onBack={() =>
                navigate(detail?.entry.kind === "thread" ? "forum" : "blog")
              }
              onOpen={openEntry}
            />
          ) : section === "home" ? (
            <HomeView
              mode={homeMode}
              loadError={loadError}
              entries={entries}
              threads={threads}
              loading={loading}
              navigate={navigate}
              openEntry={openEntry}
              onChat={openChat}
              reduced={reduced}
              onRevealed={setHomeRevealed}
              stats={stats}
            />
          ) : section === "blog" ? (
            <Blog
              entries={entries}
              loading={loading}
              loadError={loadError}
              query={query}
              onQuery={setQuery}
              tag={tag}
              onTag={setTag}
              onOpen={openEntry}
              onRetry={() => void refresh()}
              onCompose={() => startDraft("article")}
              onNavigate={navigate}
              user={user}
            />
          ) : section === "forum" ? (
            <Forum
              threads={threads}
              loading={loading}
              loadError={loadError}
              query={query}
              onQuery={setQuery}
              tag={tag}
              onTag={setTag}
              onOpen={openEntry}
              onRetry={() => void refresh()}
              onCompose={() => startDraft("thread")}
            />
          ) : section === "about" ? (
            <About onNavigate={navigate} />
          ) : section === "life" ? (
            <Life onNavigate={navigate} />
          ) : (
            <Dashboard
              user={user}
              admin={admin}
              adminError={adminError}
              config={config}
              onLogin={() => setLogin(true)}
              onCompose={() => startDraft("article")}
              onAgent={() => openChat("帮我起草一篇新文章，先和我讨论主题")}
              onLogout={() => void logout()}
              onOpen={openEntry}
              onEdit={(e) => startDraft(e.kind, e)}
              onRemove={(e) => void removeEntry(e)}
              onToggleBan={(u) => void toggleBan(u)}
              onTestEmail={() => void sendTestEmail()}
              working={working}
            />
          )}
        </Suspense>
      </div>

      {(section !== "home" || entryId) && (
        <Footer onNavigate={navigate} stats={stats} />
      )}

      {!chatOpen && (!!entryId || section !== "home" || homeRevealed) && (
        <button
          className={cn(
            "station-bot fixed bottom-6 right-6 z-[950] flex items-center gap-2.5 rounded-full border border-blue-200/90 bg-white/95 py-2 pl-3 pr-4 text-sm font-medium text-gray-800 shadow-[0_8px_28px_-6px_rgba(0,82,217,0.28)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#0052d9] hover:text-[#0052d9] hover:shadow-[0_12px_32px_-6px_rgba(0,82,217,0.36)]",
            entryId && "compact",
            (entryId || section !== "home") && "hidden md:flex",
          )}
          aria-label="打开小潘助手"
          onClick={() => openChat()}
        >
          <MiniBot />
          <span>小潘助手</span>
        </button>
      )}

      <Suspense fallback={null}>
        {chatMounted && (
          <AgentSheet
            open={chatOpen}
            onOpenChange={setChatOpen}
            config={config}
            messages={messages}
            input={chatInput}
            onInput={setChatInput}
            onSend={(text) => void sendChat(text)}
            onStop={() => chatController.current?.abort()}
            onReset={resetChat}
            thinking={thinking}
            status={agentStatus}
            error={chatError}
            tools={toolNames}
            reading={detail?.entry ?? null}
            onOpen={openEntry}
            reduced={reduced}
          />
        )}
        {searchMounted && (
          <CommandPalette
            open={searchOpen}
            onOpenChange={setSearchOpen}
            entries={entries}
            threads={threads}
            onOpen={openEntry}
            onNavigate={navigate}
          />
        )}
        {loginMounted && (
          <LoginDialog
            open={login}
            onOpenChange={setLogin}
            config={config}
            value={loginKey}
            onValue={setLoginKey}
            onSubmit={signIn}
            onUserAuth={userAuth}
            working={working}
            error={loginError}
            onClearError={() => setLoginError("")}
          />
        )}
        {profileMounted && user && (
          <ProfileDialog
            open={profileOpen}
            onOpenChange={setProfileOpen}
            user={user}
            onUserUpdated={(next, msg) => {
              setUser(next);
              setToast(msg);
              void refresh();
              if (entryId) void getDetail(entryId);
            }}
            onDashboard={() => navigate("dashboard")}
            onLogout={() => void logout()}
          />
        )}
        {editorMounted && (
          <EditorDialog
            draft={draft}
            onChange={setDraft}
            onClose={() => setDraft(null)}
            onSave={(status) => void saveDraft(status)}
            onOpen={openEntry}
            onAgent={() =>
              openChat(
                "帮我润色这段内容：\n" + (draft?.body.slice(0, 2400) || ""),
              )
            }
            working={working}
            error={editorError}
            preview={preview}
            onPreview={() => setPreview((v) => !v)}
            savedLocal={savedLocal}
          />
        )}
      </Suspense>

      {toast && (
        <div
          className="fixed bottom-24 left-1/2 z-[1300] flex -translate-x-1/2 items-center gap-2 rounded-md bg-navy px-5 py-2.5 text-sm text-white shadow-xl"
          role="status"
        >
          <Check className="h-4 w-4 text-aqua" />
          {toast}
        </div>
      )}
    </div>
  );
}
