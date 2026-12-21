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
  SiteConfig,
  SiteStats,
  User,
} from "./types";
import { useCatalog } from "./hooks/useCatalog";
import { useNavigation } from "./hooks/useNavigation";
import { useDraft } from "./hooks/useDraft";
import { conversation, readEvents, type ChatMessage } from "./lib/chat";
import { useDetail } from "./hooks/useDetail";
import HomeView from "./views/Home";
import Navbar, { navItems } from "./components/Navbar";
import Footer from "./components/Footer";
import Mascot from "./components/Mascot";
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

const toolLabels: Record<string, string> = {
  search_content: "检索站内内容",
  read_content: "阅读文章",
  navigate: "站内导航",
  draft_article: "整理博客草稿",
};

export default function App() {
  const {
    section,
    entryId,
    filters,
    homeMode,
    navigate,
    openEntry,
    backToList,
    changeFilters,
  } = useNavigation();
  const { detail, detailError, getDetail } = useDetail(entryId);
  const articles = useCatalog("articles");
  const discussions = useCatalog("threads");
  const entries = articles.items;
  const threads = discussions.items;
  const refresh = () =>
    Promise.all([articles.refresh(), discussions.refresh()]);
  const currentEntry = useRef(entryId);
  currentEntry.current = entryId;
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<SiteConfig>({
    qqEnabled: false,
    agentMode: "local",
    model: "",
  });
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
  const {
    draft,
    setDraft,
    begin,
    close,
    dirty,
    savedLocal,
    preview,
    setPreview,
    editorError,
    setEditorError,
    editingWithGuide,
    setEditingWithGuide,
  } = useDraft();
  const pendingCompose = useRef<Draft["kind"] | null>(null);
  const hasEditor = useRef(false);
  hasEditor.current = !!draft;
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [admin, setAdmin] = useState<AdminData | null>(null);
  const [adminError, setAdminError] = useState("");
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [toast, setToast] = useState("");
  const reduced = useReducedMotion();
  const [homeRevealed, setHomeRevealed] = useState(false);
  const chatController = useRef<AbortController | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const chatMounted = useOnceOpened(chatOpen);
  const searchMounted = useOnceOpened(searchOpen);
  const loginMounted = useOnceOpened(login);
  const profileMounted = useOnceOpened(profileOpen);
  const editorMounted = useOnceOpened(!!draft);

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
    const controller = new AbortController();
    const signal = controller.signal;
    // Authentication, configuration and each feed fail independently.
    api<User | null>("/me", { signal })
      .then((u) => {
        if (!signal.aborted) setUser(u);
      })
      .catch(() => {});
    api<SiteConfig>("/config", { signal })
      .then((c) => {
        if (!signal.aborted) setConfig(c);
      })
      .catch(() => {});
    const visitedKey = "panpan-visited";
    let firstVisit = false;
    try {
      firstVisit = !sessionStorage.getItem(visitedKey);
      if (firstVisit) sessionStorage.setItem(visitedKey, "1");
    } catch {
      // Private browsing can block storage. A read-only count is enough.
      firstVisit = false;
    }
    if (firstVisit) {
      api<SiteStats>("/visit", { method: "POST", body: "{}" })
        .then(setStats)
        .catch(() => void refreshStats());
    } else {
      void refreshStats();
    }
    return () => {
      controller.abort();
      chatController.current?.abort();
    };
  }, [refreshStats]);

  useEffect(() => {
    setSearchOpen(false);
    setReply("");
    setReplyError("");
    if (section !== "home" || entryId) setHomeRevealed(false);
  }, [entryId, section]);

  useEffect(() => {
    if (section === "dashboard" && user?.role === "admin") void refreshAdmin();
  }, [section, user, refreshAdmin]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || login || draft || profileOpen)
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (document.querySelector(".guide-shell[open]")) return;
        setSearchOpen((v) => !v);
        return;
      }
      if (e.key !== "Escape" || searchOpen || chatOpen) return;
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input, textarea, [contenteditable="true"]')
      )
        return;
      if (entryId)
        backToList(detail?.entry.kind === "thread" ? "forum" : "blog");
      else if (section !== "home") navigate("home");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [
    navigate,
    backToList,
    login,
    profileOpen,
    searchOpen,
    draft,
    chatOpen,
    entryId,
    detail,
    section,
  ]);

  useEffect(() => {
    if (!document.querySelector('[role="dialog"]'))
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

  function startDraft(kind: Draft["kind"], existing?: Entry) {
    if (!user) {
      pendingCompose.current = kind;
      setLogin(true);
      return;
    }
    setChatOpen(false);
    begin(user, kind, existing);
  }

  function resumeComposer(owner: User) {
    const kind = pendingCompose.current;
    pendingCompose.current = null;
    if (!kind || (kind === "article" && owner.role !== "admin")) return false;
    setChatOpen(false);
    begin(owner, kind);
    return true;
  }

  async function saveDraft(status: string) {
    if (!draft || working) return;
    setWorking(true);
    setEditorError("");
    try {
      const { id, ...body } = draft;
      const e = await api<Entry>(
        id ? "/entries/" + encodeURIComponent(id) : "/entries",
        {
          method: id ? "PUT" : "POST",
          body: JSON.stringify({ ...body, status }),
        },
      );
      close(true);
      setToast(
        status === "published"
          ? "已发布，新的灵感上线了！"
          : "草稿已保存到服务器",
      );
      await refresh();
      if (user?.role === "admin") void refreshAdmin();
      if (status === "published") {
        if (currentEntry.current === e.id) void getDetail(e.id);
        else openEntry(e.id);
      } else navigate("dashboard");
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
      if (!resumeComposer(u)) navigate("dashboard");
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
      resumeComposer(u);
      if (entryId) void getDetail(entryId);
    } catch (e) {
      setLoginError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      resetChat();
      setChatOpen(false);
      setUser(null);
      setAdmin(null);
      if (detail?.entry.status === "draft" || section === "dashboard")
        navigate("blog");
      else if (entryId) void getDetail(entryId);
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
    if (!entryId || working || !reply.trim()) return;
    setWorking(true);
    setReplyError("");
    try {
      await api("/entries/" + encodeURIComponent(entryId) + "/replies", {
        method: "POST",
        body: JSON.stringify({ body: reply }),
      });
      if (currentEntry.current === entryId) setReply("");
      await getDetail(entryId);
      void (detail?.entry.kind === "thread" ? discussions : articles).refresh();
    } catch (e) {
      if (currentEntry.current === entryId) setReplyError((e as Error).message);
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
      await api("/entries/" + encodeURIComponent(entryId) + "/like", {
        method: "POST",
        body: "{}",
      });
      await getDetail(entryId);
      void (detail?.entry.kind === "thread" ? discussions : articles).refresh();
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
    if (!text.trim() || chatController.current) return;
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
          messages: conversation(next),
          entryId: editingWithGuide ? "" : detail?.entry.id || "",
        }),
        signal: controller.signal,
      });
      for await (const event of readEvents(res)) {
        if (controller.signal.aborted) return;
        const { name, data } = event;
        if (name === "status") setAgentStatus(data.message);
        if (name === "tool") {
          const label = toolLabels[data.name] || "正在处理…";
          setToolNames((old) => [...old, label]);
          setAgentStatus(label);
        }
        if (name === "action") {
          if (data.type === "navigate" && !hasEditor.current) {
            const target = data.target === "projects" ? "blog" : data.target;
            if (target === "blog" || target === "forum" || target === "about")
              navigate(target);
          }
          if (data.type === "draft" && user?.role === "admin") {
            if (hasEditor.current) {
              setMessages((old) => [
                ...old,
                {
                  role: "assistant",
                  content: "## " + data.title + "\n\n" + data.body,
                },
              ]);
            } else {
              if (
                begin(user, "article", undefined, {
                  kind: "article",
                  title: data.title,
                  body: data.body,
                  tags: data.tags,
                  status: "draft",
                })
              ) {
                setChatOpen(false);
                setToast("小潘已准备好草稿，等你检查");
              }
            }
          }
        }
        if (name === "answer")
          setMessages((old) => [
            ...old,
            { role: "assistant", content: data.text },
          ]);
        if (name === "error") throw new Error(data.message);
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setChatError(
          e instanceof TypeError
            ? "网络连接中断，请稍后重试"
            : (e as Error).message,
        );
    } finally {
      if (chatController.current === controller) {
        setThinking(false);
        setAgentStatus("");
        chatController.current = null;
      }
    }
  }

  const openChat = (prompt = "") => {
    setChatOpen(true);
    if (prompt) setChatInput(prompt);
  };

  const resetChat = () => {
    chatController.current?.abort();
    chatController.current = null;
    setChatInput("");
    setThinking(false);
    setMessages([]);
    setToolNames([]);
    setChatError("");
    setAgentStatus("");
  };

  const overMedia = !entryId && section !== "dashboard";
  const backTarget =
    detail?.entry.kind === "thread" ||
    (!detail && history.state?.list === "forum")
      ? "forum"
      : "blog";
  return (
    <div className="relative flex min-h-screen flex-col">
      <a
        href="#station-main"
        className="skip-content"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
      >
        跳到主要内容
      </a>
      <Navbar
        section={entryId ? backTarget : section}
        entryId={entryId}
        user={user}
        overMedia={overMedia}
        visible={!!entryId || section !== "home" || homeRevealed}
        onNavigate={navigate}
        onAssistant={() => openChat()}
        onSearch={() => setSearchOpen(true)}
        onLogin={() => setLogin(true)}
        onProfile={() => setProfileOpen(true)}
      />

      <div
        id="station-main"
        ref={mainRef}
        tabIndex={-1}
        className="min-w-0 flex-1 outline-none"
      >
        <Suspense
          fallback={
            <div className="route-pending" role="status">
              <span />
              正在打开…
            </div>
          }
        >
          {entryId ? (
            <EntryDetail
              key={entryId}
              onRetry={() => void getDetail(entryId)}
              onTag={(tag) => navigate(backTarget, { tag })}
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
              onBack={() => backToList(backTarget)}
              onOpen={openEntry}
            />
          ) : section === "home" ? (
            <HomeView
              mode={homeMode}
              loadError={articles.error}
              onRetry={() => void refresh()}
              forumError={discussions.error}
              forumLoading={discussions.loading}
              entries={entries}
              threads={threads}
              loading={articles.loading}
              navigate={navigate}
              openEntry={openEntry}
              onChat={openChat}
              reduced={reduced}
              onRevealed={setHomeRevealed}
              stats={stats}
            />
          ) : section === "blog" ? (
            <Blog
              catalog={articles}
              filters={filters}
              onFilter={changeFilters}
              onOpen={openEntry}
              onCompose={() => startDraft("article")}
              onNavigate={navigate}
              user={user}
            />
          ) : section === "forum" ? (
            <Forum
              catalog={discussions}
              filters={filters}
              onFilter={changeFilters}
              onOpen={openEntry}
              onCompose={() => startDraft("thread")}
            />
          ) : section === "about" ? (
            <About onNavigate={navigate} entries={entries} onOpen={openEntry} />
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

      {(!!entryId || section !== "home" || homeRevealed) && (
        <Mascot
          open={chatOpen}
          home={!entryId && section === "home"}
          reading={!!entryId}
          thinking={thinking}
          answers={messages.filter((m) => m.role === "assistant").length}
          reduced={reduced}
          onOpen={() => openChat()}
        />
      )}

      <Suspense fallback={null}>
        {chatMounted && (
          <AgentSheet
            open={chatOpen}
            onOpenChange={(v) => {
              setChatOpen(v);
              if (!v) setEditingWithGuide(false);
            }}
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
            onOpen={(id) => {
              setChatOpen(false);
              setEditingWithGuide(false);
              openEntry(id);
            }}
            editing={editingWithGuide}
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
            onOpenChange={(open) => {
              setLogin(open);
              if (!open) {
                pendingCompose.current = null;
                setLoginError("");
                setLoginKey("");
              }
            }}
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
            draft={editingWithGuide && chatOpen ? null : draft}
            dirty={dirty}
            canAssist={config.agentMode === "deepseek"}
            onChange={setDraft}
            onClose={() => {
              if (!working) close();
            }}
            onSave={(status) => void saveDraft(status)}
            onOpen={(id) => {
              if (close()) openEntry(id);
            }}
            onAgent={() => {
              setEditingWithGuide(true);
              openChat(
                "帮我润色这段内容：\n" + (draft?.body.slice(0, 2400) || ""),
              );
            }}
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
          className="pointer-events-none fixed bottom-24 left-1/2 z-[1300] flex w-max max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-2xl bg-navy px-5 py-2.5 text-sm text-white shadow-xl"
          role="status"
        >
          <Check className="h-4 w-4 text-aqua" />
          {toast}
        </div>
      )}
    </div>
  );
}
