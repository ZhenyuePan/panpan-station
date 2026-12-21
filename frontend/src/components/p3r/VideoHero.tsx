import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Play, SkipForward } from "lucide-react";
import { follow, type Navigate } from "@/lib/routes";
import {
  getCachedHeroSources,
  preloadHeroSources,
  type HeroSources,
} from "@/lib/heroMedia";
import WaveCurtain from "./WaveCurtain";
import ScrollCue from "./ScrollCue";

export type HomeMode = "welcome" | "dive" | "loop";

export default function VideoHero({
  mode,
  reduced,
  navigate,
  onRevealed,
  onScroll,
}: {
  mode: HomeMode;
  reduced: boolean;
  navigate: Navigate;
  onRevealed: (value: boolean) => void;
  onScroll: () => void;
}) {
  const welcome = mode === "welcome" && !reduced;
  const intro = useRef<HTMLVideoElement>(null);
  const loop = useRef<HTMLVideoElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [curtain, setCurtain] = useState(welcome);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [skipped, setSkipped] = useState(mode === "loop" || reduced);
  const [inWater, setInWater] = useState(false);
  const [looping, setLooping] = useState(false);
  const [sources, setSources] = useState<HeroSources | null>(() =>
    welcome ? null : getCachedHeroSources(),
  );
  const still = reduced || failed;
  const showPoster = still || skipped;
  const ready = showPoster || inWater || looping;
  const unlocked = ready || !welcome;
  const skip = useCallback(() => {
    setSkipped(true);
    setCurtain(false);
  }, []);
  const fail = useCallback(() => setFailed(true), []);

  // Warm the session cache behind the curtain. Do not also issue two video
  // requests on the same visit. A direct return from an inner page streams
  // immediately from the native media cache when there is no warm blob.
  useEffect(() => {
    if (sources || still) return;
    let cancelled = false;
    void preloadHeroSources().then((result) => {
      if (!cancelled) setSources(result);
    });
    const timeout = setTimeout(fail, 5500);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [sources, still, fail]);

  useEffect(() => {
    onRevealed(unlocked);
    document.body.classList.toggle("p3r-home-locked", !unlocked);
    return () => document.body.classList.remove("p3r-home-locked");
  }, [unlocked, onRevealed]);

  useEffect(() => {
    if (ready) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.isComposing &&
        !event.defaultPrevented &&
        !document.querySelector('[role="dialog"]')
      )
        skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, skip]);

  useEffect(() => {
    if (still || curtain || !sources) return;
    const node = hero.current;
    const first = intro.current;
    const water = loop.current;
    if (!node || !water) return;
    let active: HTMLVideoElement = first || water;
    let disposed = false;
    let visible = true;
    let timer = 0;
    let frame = 0;
    const play = () => {
      clearTimeout(timer);
      const video = active;
      if (paused || !visible || document.hidden) {
        video.pause();
        return;
      }
      const start = video.currentTime;
      timer = window.setTimeout(() => {
        if (
          !document.hidden &&
          visible &&
          !video.ended &&
          (video.readyState < 2 || video.paused || video.currentTime === start)
        )
          fail();
      }, 5000);
      video
        .play()
        .then(() => {
          if (disposed || video !== active) return;
          if (video === water)
            frame = requestAnimationFrame(() => setLooping(true));
        })
        .catch((error) => {
          if (!disposed && error.name !== "AbortError") fail();
        });
    };
    const handoff = () => {
      active = water;
      play();
    };
    first?.addEventListener("ended", handoff);
    const observer = new IntersectionObserver(
      ([entry]) => {
        const inView = entry.isIntersecting && entry.intersectionRatio > 0.12;
        if (visible === inView) return;
        visible = inView;
        play();
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", play);
    if (first?.ended) active = water;
    play();
    return () => {
      disposed = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      first?.removeEventListener("ended", handoff);
      document.removeEventListener("visibilitychange", play);
      active.pause();
    };
  }, [curtain, sources, still, skipped, paused, fail]);

  return (
    <section
      ref={hero}
      className={"station-hero" + (ready ? " in-water" : "")}
      aria-label="小站首屏"
    >
      {curtain && !still && <WaveCurtain onDone={() => setCurtain(false)} />}
      <div className="hero-media" aria-hidden="true">
        {showPoster && (
          <img
            src="/media/fv-poster.webp"
            alt=""
            width={1280}
            height={720}
            fetchPriority="high"
            className="station-poster"
          />
        )}
        {!still && sources && (
          <>
            {!skipped && (
              <video
                ref={intro}
                className={"p3r-video" + (looping ? " invisible" : "")}
                muted
                playsInline
                preload="auto"
                tabIndex={-1}
                src={sources.intro}
                onError={fail}
                onTimeUpdate={
                  inWater
                    ? undefined
                    : (e) => {
                        if (e.currentTarget.currentTime >= 1.52)
                          setInWater(true);
                      }
                }
              />
            )}
            <video
              ref={loop}
              className={"p3r-video" + (looping ? "" : " invisible")}
              muted
              loop
              playsInline
              preload="auto"
              tabIndex={-1}
              src={sources.loop}
              onError={fail}
            />
          </>
        )}
      </div>
      {welcome && !ready && (
        <div
          className={
            "hero-greeting" + (!curtain && sources ? " is-leaving" : "")
          }
        >
          <p>你好，我等待已久的人。</p>
          <p>
            欢迎来到潘潘的小站。
            <br />
            很高兴和你分享我的故事。
          </p>
        </div>
      )}
      {!ready && (
        <button className="intro-skip" onClick={skip}>
          跳过开场
          <SkipForward size={15} />
        </button>
      )}
      {ready && (
        <>
          <div className="hero-type">
            <small>Notes / Code / Life</small>
            <h1 aria-label="Panpan Station">
              <span>PANPAN</span>
              <span>
                STATION<b>.</b>
              </span>
            </h1>
            <p>一起折腾点有意思的。</p>
            <div className="hero-actions">
              <a
                href="/blog"
                onClick={(e) => follow(e, () => navigate("blog"))}
              >
                阅读博客
                <ArrowUpRight />
              </a>
              <a
                href="/forum"
                onClick={(e) => follow(e, () => navigate("forum"))}
              >
                逛逛社区
                <ArrowUpRight />
              </a>
            </div>
          </div>
          <ScrollCue onClick={onScroll} />
          {!still && (
            <button
              className="hero-play"
              onClick={() => setPaused(!paused)}
              title={paused ? "播放背景视频" : "暂停背景视频"}
              aria-label={paused ? "播放背景视频" : "暂停背景视频"}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          )}
        </>
      )}
    </section>
  );
}
