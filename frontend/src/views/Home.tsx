import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Heart, MessageCircle } from "lucide-react";
import VideoHero from "@/components/p3r/VideoHero";
import WaveCurtain from "@/components/p3r/WaveCurtain";
import ScrollCue from "@/components/p3r/ScrollCue";
import Footer from "@/components/Footer";
import { cn, excerpt } from "@/lib/utils";
import {
  getCachedHeroSources,
  preloadHeroSources,
  type HeroSources,
} from "@/lib/heroMedia";
import type { Entry, Section, SiteStats } from "@/types";

const urlSkip =
  new URLSearchParams(location.search).get("skip_intro") === "true";
// Opening plays once per page load; returning to Home from another view
// (or ?skip_intro=true) goes straight to the hero video + editorial content.
let introPlayed = false;

const formatDotDate = (value: string) => {
  const d = new Date(value);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
};

const readingMinutes = (body: string) =>
  Math.max(1, Math.round(body.replace(/\s+/g, "").length / 400));

export default function Home({
  entries,
  threads,
  loading,
  navigate,
  openEntry,
  onChat,
  reduced,
  onRevealed,
  stats,
}: {
  entries: Entry[];
  threads: Entry[];
  loading: boolean;
  navigate: (s: Section) => void;
  openEntry: (id: string) => void;
  onChat: (prompt?: string) => void;
  reduced: boolean;
  onRevealed: (v: boolean) => void;
  stats?: SiteStats | null;
}) {
  const [skipIntro] = useState(() => urlSkip || introPlayed);
  const introRef = useRef<HTMLVideoElement>(null);
  const loopRef = useRef<HTMLVideoElement>(null);
  const aboutRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const revealTimer = useRef(0);
  const startedRef = useRef(false);

  const [curtainDone, setCurtainDone] = useState(false);
  const [loopOn, setLoopOn] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [tab, setTab] = useState<"latest" | "popular">("latest");
  const [sources, setSources] = useState<HeroSources>(getCachedHeroSources);

  // Preload both clips into RAM Blob URLs immediately (during the 3.5s curtain)
  // so intro -> loop handoff and returns to Home never stall or flash.
  // Never swap <video src> once playback has started so slow networks never reset mid-play.
  useEffect(() => {
    if (reduced) return;
    let alive = true;
    void preloadHeroSources().then((next) => {
      if (alive && !startedRef.current) setSources(next);
    });
    return () => {
      alive = false;
    };
  }, [reduced]);

  const likeCount = useMemo(
    () => [...entries, ...threads].reduce((n, e) => n + e.likes, 0),
    [entries, threads],
  );

  const featured = useMemo(() => {
    const list =
      tab === "popular"
        ? [...entries].sort(
            (a, b) =>
              b.likes + b.replyCount - (a.likes + a.replyCount) ||
              b.created.localeCompare(a.created),
          )
        : entries;
    return list.slice(0, 3);
  }, [entries, tab]);

  // Lock page scroll only while the initial opening curtain/text is running.
  useEffect(() => {
    if (!revealed && !reduced) {
      document.body.classList.add("p3r-home-locked");
    } else {
      document.body.classList.remove("p3r-home-locked");
    }
    return () => {
      document.body.classList.remove("p3r-home-locked");
    };
  }, [revealed, reduced]);

  useEffect(() => {
    return () => {
      introPlayed = true;
      window.clearTimeout(revealTimer.current);
    };
  }, []);

  const startDive = useCallback(
    (delay = 2000) => {
      startedRef.current = true;
      if (skipIntro) {
        setLoopOn(true);
        loopRef.current?.play().catch(() => {});
      } else {
        introRef.current?.play().catch(() => {});
      }
      const reveal = () => {
        setRevealed(true);
        onRevealed(true);
      };
      if (delay === 0) reveal();
      else revealTimer.current = window.setTimeout(reveal, delay);
    },
    [onRevealed, skipIntro],
  );

  // Seamless intro -> loop handoff: start loop video and only fade it in once
  // it has a decoded frame playing, so there is never a blank/poster flash.
  useEffect(() => {
    const v1 = introRef.current;
    const v2 = loopRef.current;
    if (!v1 || !v2 || reduced || skipIntro) return;
    const revealLoop = () => setLoopOn(true);
    const onEnded = () => {
      if (v2.readyState >= 2) {
        revealLoop();
        v2.play().catch(() => {});
      } else {
        v2.addEventListener("playing", revealLoop, { once: true });
        v2.play().catch(revealLoop);
      }
    };
    v1.addEventListener("ended", onEnded);
    return () => {
      v1.removeEventListener("ended", onEnded);
      v2.removeEventListener("playing", revealLoop);
    };
  }, [reduced, skipIntro, sources]);

  // If Blob sources finish resolving while skipped-intro loop is active, ensure playback stays running.
  useEffect(() => {
    if (reduced) return;
    if (skipIntro || loopOn) {
      loopRef.current?.play().catch(() => {});
    }
  }, [sources, reduced, skipIntro, loopOn]);

  // skip_intro / reduced-motion bypass the curtain
  useEffect(() => {
    if (reduced) {
      setRevealed(true);
      onRevealed(true);
      return;
    }
    if (skipIntro) {
      startDive(0);
    } else {
      onRevealed(false);
    }
  }, [reduced, skipIntro, startDive, onRevealed]);

  const onCurtainDone = useCallback(() => {
    setCurtainDone(true);
    introPlayed = true;
    startDive();
  }, [startDive]);

  // Subtle scroll reveal for editorial sections
  useEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    const reveals = node.querySelectorAll<HTMLElement>(".p3r-reveal");
    if (reduced) {
      reveals.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (list) => {
        for (const item of list) {
          if (item.isIntersecting) {
            item.target.classList.add("is-visible");
            observer.unobserve(item.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    reveals.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [loading, reduced, revealed]);

  const scrollToAbout = () => {
    aboutRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      {!reduced && !skipIntro && !curtainDone && (
        <WaveCurtain onDone={onCurtainDone} />
      )}

      <div ref={contentRef} className="relative z-10 flex flex-1 flex-col">
        {/* ---- Hero First View (Official P3R framing) ---- */}
        <section
          className="relative h-screen overflow-hidden bg-white"
          aria-label="小站首屏"
        >
          <VideoHero
            reduced={reduced}
            shown={curtainDone || skipIntro || reduced}
            loopOn={loopOn}
            skipIntro={skipIntro}
            sources={sources}
            introRef={introRef}
            loopRef={loopRef}
          />
          {!skipIntro && (
            <div className="p3r-centertext relative z-10 flex h-full w-full items-center justify-center px-6 text-center text-ink">
              <div className="max-w-2xl">
                <h1 className="text-3xl font-semibold tracking-[0.12em] sm:text-4xl">
                  你好，我等待已久的人。
                </h1>
                <p className="mt-6 text-base leading-8 tracking-[0.08em] text-ink/70 sm:text-lg">
                  欢迎来到潘潘的小站。
                  <br />
                  很高兴和你分享我的故事。
                </p>
              </div>
            </div>
          )}

          {revealed && (
            <>
              {/* Upper-left high-contrast serif lockup (like "PERSONA3 RELOAD / NOW ON SALE") */}
              <div className="p3r-fade-in pointer-events-none absolute left-5 top-24 z-10 sm:left-8 sm:top-28">
                <p className="p3r-editorial-title text-sm tracking-[0.06em] sm:text-lg">
                  PANPAN STATION
                </p>
                <p className="p3r-editorial-title mt-0.5 text-xl tracking-[0.02em] sm:text-[28px]">
                  NOTES &amp; CODE
                </p>
              </div>
              <ScrollCue onClick={scrollToAbout} />
            </>
          )}
        </section>

        {revealed && (
          <>
            {/* ---- Band 1: Introduction (Official P3R Ice Mist -> Story Sky) ---- */}
            <section
              ref={aboutRef}
              id="about"
              aria-label="关于潘潘"
              className="relative overflow-hidden bg-gradient-to-b from-[#e5eef6] via-[#d3e2f0] to-[#c2d6ea] pt-24 sm:pt-32"
            >
              <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 sm:px-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
                {/* Left editorial copy + SPEC-style hairline profile + P3R gradient pill CTA */}
                <div className="p3r-reveal">
                  <p className="p3r-display text-[10px] text-[#0089db]">
                    Behind the station
                  </p>
                  <h2 className="p3r-editorial-title mt-3 text-5xl leading-none sm:text-6xl lg:text-[68px]">
                    Introduction
                  </h2>

                  <div className="mt-8 space-y-4 text-[15px] leading-8 text-ink/90 sm:text-base">
                    <p>
                      你好，我是潘潘。喜欢研究底层技术，也喜欢把脑海里的想法变成能摸得到、用得上的东西。
                    </p>
                    <p>
                      这个小站用来存放学习笔记、开源源码阅读记录和各种小实验。最近的探索围绕
                      AI 推理引擎、缓存与分布式存储展开。
                    </p>
                  </div>

                  {/* Official P3R SPEC-style clean hairline profile list */}
                  <dl className="mt-8 divide-y divide-ink/15 border-y border-ink/15 text-sm">
                    <div className="grid grid-cols-[88px_1fr] gap-4 py-3">
                      <dt className="font-semibold text-ink/60">站长</dt>
                      <dd className="text-ink">潘潘 · Human behind the code</dd>
                    </div>
                    <div className="grid grid-cols-[88px_1fr] gap-4 py-3">
                      <dt className="font-semibold text-ink/60">正在折腾</dt>
                      <dd className="text-ink">
                        vLLM · SGLang · Mooncake · AI Infrastructure
                      </dd>
                    </div>
                    <div className="grid grid-cols-[88px_1fr] gap-4 py-3">
                      <dt className="font-semibold text-ink/60">小站记录</dt>
                      <dd className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink">
                        <span>
                          <strong className="font-bold">
                            {entries.length}
                          </strong>{" "}
                          篇文章
                        </span>
                        <span className="text-ink/25">/</span>
                        <span>
                          <strong className="font-bold">
                            {threads.length}
                          </strong>{" "}
                          个讨论
                        </span>
                        <span className="text-ink/25">/</span>
                        <span>
                          <strong className="font-bold">{likeCount}</strong>{" "}
                          次获赞
                        </span>
                      </dd>
                    </div>
                  </dl>

                  {/* Official P3R stadium pill gradient CTA + minimal text arrow link */}
                  <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                    <button
                      type="button"
                      onClick={() => navigate("about")}
                      className="p3r-pill-btn min-w-[240px] px-8 py-3.5 text-sm sm:min-w-[280px] sm:text-base"
                    >
                      <span>了解更多关于我</span>
                      <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChat()}
                      className="group inline-flex items-center gap-2 py-2 text-sm font-semibold tracking-wide text-ink transition-colors hover:text-[#0089db]"
                    >
                      <span>问问小潘助手</span>
                      <ArrowRight className="h-4 w-4 stroke-[1.75] transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>

                {/* Right sharp 0px-radius architectural portrait frame (P3R character/story framing) */}
                <div className="p3r-reveal flex justify-center lg:justify-end">
                  <button
                    type="button"
                    onClick={() => navigate("about")}
                    className="group block w-full max-w-[360px] text-left"
                    aria-label="进入关于我页面"
                  >
                    <div className="relative border border-ink/15 bg-white p-3 transition-transform duration-300 group-hover:-translate-y-1">
                      <div className="overflow-hidden bg-[#e5eef6]">
                        <img
                          src="/panpan-avatar.jpg"
                          alt="潘潘的头像"
                          width={360}
                          height={360}
                          loading="lazy"
                          decoding="async"
                          className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between px-1 pb-0.5 text-ink">
                        <div>
                          <p className="text-sm font-bold tracking-wider">
                            Panpan
                          </p>
                          <p className="text-[11px] tracking-widest text-ink/55">
                            STATION MASTER
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-ink/80 transition-colors group-hover:text-[#0089db]">
                          PROFILE
                          <ArrowRight className="h-3.5 w-3.5 stroke-[1.75] transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Official P3R Dark Hour hairline epigraph + giant stroked watermark */}
              <div className="mt-20 flex flex-col items-center sm:mt-28">
                <div className="h-12 w-px bg-ink/55" aria-hidden="true" />
                <p className="mt-4 text-center font-serif text-xs leading-6 tracking-[0.14em] text-ink/75 sm:text-sm">
                  Station Archive
                  <br />
                  While I read, I build
                  <br />
                  Stay curious
                </p>
                <div
                  className="p3r-watermark mt-8 w-full overflow-hidden text-center text-[17vw] leading-none"
                  aria-hidden="true"
                >
                  PANPAN
                </div>
              </div>
            </section>

            {/* ---- Band 2: Library (Pure White Editorial Blog Showcase like P3R BUY NOW!) ---- */}
            <section
              aria-label="最新文章"
              className="bg-white px-6 py-24 sm:px-10 sm:py-28"
            >
              <div className="mx-auto max-w-6xl">
                <div className="p3r-reveal text-center">
                  <span className="inline-block bg-[#2cb6f2] px-4 py-1 text-[11px] font-bold tracking-[0.2em] text-white">
                    LATEST ARTICLES
                  </span>
                  <h2 className="p3r-editorial-title mt-4 text-5xl leading-none sm:text-6xl">
                    Library
                  </h2>
                  <p className="mt-4 text-sm text-ink/70 sm:text-base">
                    技术笔记、源码阅读记录，以及值得留下的思考瞬间。
                  </p>
                </div>

                {/* Official P3R sharp 0px-radius rectangular 2-column tab bar with downward caret */}
                <div
                  className="mx-auto mt-10 grid max-w-2xl grid-cols-2"
                  role="tablist"
                  aria-label="文章筛选"
                >
                  {(
                    [
                      ["latest", "最新发布"],
                      ["popular", "热门精选"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className={cn(
                        "p3r-tab py-3.5 text-center text-sm tracking-widest sm:py-4 sm:text-base",
                        tab === id && "p3r-tab-active",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <p className="py-16 text-center text-sm text-ink/55">
                    正在整理书架…
                  </p>
                ) : (
                  <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {featured.map((entry, idx) => {
                      const tags = entry.tags
                        .split(",")
                        .filter(Boolean)
                        .slice(0, 2);
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => openEntry(entry.id)}
                          aria-label={`阅读 ${entry.title}`}
                          className="group relative flex h-full flex-col border border-ink/15 bg-white text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#0089db]"
                        >
                          {/* Subtle top hover accent bar */}
                          <span
                            className="h-[3px] w-full bg-ink/10 transition-colors duration-300 group-hover:bg-gradient-to-r group-hover:from-[#0089db] group-hover:to-[#001eb0]"
                            aria-hidden="true"
                          />
                          <div className="flex flex-1 flex-col p-6">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono font-semibold tracking-wider text-[#1ba8f0]">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <span className="text-ink/50">
                                {formatDotDate(entry.created)} ·{" "}
                                {readingMinutes(entry.body)} 分钟阅读
                              </span>
                            </div>

                            {tags.length > 0 && (
                              <div className="mt-4 flex flex-wrap gap-1.5">
                                {tags.map((t) => (
                                  <span
                                    key={t}
                                    className="bg-[#e5eef6] px-2.5 py-0.5 text-[11px] font-medium text-ink"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}

                            <h3 className="mt-3 line-clamp-2 text-xl font-bold leading-snug text-ink transition-colors group-hover:text-[#0089db]">
                              {entry.title}
                            </h3>

                            <div className="mt-3 flex-1">
                              <p className="line-clamp-3 text-sm leading-7 text-ink/70">
                                {excerpt(entry.body, 140)}
                              </p>
                            </div>

                            <div className="mt-6 flex items-center justify-between border-t border-ink/10 pt-4 text-xs">
                              <span className="flex items-center gap-3 text-ink/50">
                                <span className="inline-flex items-center gap-1">
                                  <Heart className="h-3.5 w-3.5" />
                                  {entry.likes}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  {entry.replyCount}
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1.5 font-semibold tracking-wider text-ink transition-colors group-hover:text-[#0089db]">
                                READ MORE
                                <ArrowRight className="h-3.5 w-3.5 stroke-[1.75] transition-transform group-hover:translate-x-1" />
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Official P3R stadium pill gradient CTA */}
                <div className="mt-14 text-center">
                  <button
                    type="button"
                    onClick={() => navigate("blog")}
                    className="p3r-pill-btn min-w-[260px] px-10 py-4 text-sm sm:min-w-[340px] sm:text-base"
                  >
                    <span>进入博客书架</span>
                    <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                  </button>
                </div>
              </div>
            </section>

            <Footer onNavigate={navigate} stats={stats} />
          </>
        )}
      </div>
    </div>
  );
}
