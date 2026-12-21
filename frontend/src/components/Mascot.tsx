import { useEffect, useRef, useState } from "react";
import { Minus, Maximize2 } from "lucide-react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Mood } from "@/lib/mascot";
import AssistantAvatar from "./AssistantAvatar";

const saveData = (
  navigator as Navigator & { connection?: { saveData?: boolean } }
).connection?.saveData;
const storageKey = "panpan:mascot-folded";

export default function Mascot({
  open,
  thinking,
  answers,
  onOpen,
  home,
  reduced,
  reading,
}: {
  open: boolean;
  thinking: boolean;
  answers: number;
  onOpen: () => void;
  home: boolean;
  reduced: boolean;
  reading: boolean;
}) {
  const largeScreen = useMediaQuery(
    "(min-width: 1024px) and (min-height: 540px)",
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const [folded, setFolded] = useState(() => {
    try {
      const pref = localStorage.getItem(storageKey);
      return pref === null ? !!saveData : pref === "1";
    } catch {
      return false;
    }
  });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const lastAnswer = useRef(answers);
  const mood = useRef<Mood>("idle");
  const active = largeScreen && !folded && !failed && !reduced;
  useEffect(() => {
    if (answers <= lastAnswer.current) {
      lastAnswer.current = answers;
      setSpeaking(false);
      return;
    }
    lastAnswer.current = answers;
    setSpeaking(true);
    const timer = setTimeout(() => setSpeaking(false), 2400);
    return () => clearTimeout(timer);
  }, [answers]);
  useEffect(() => {
    mood.current = thinking ? "thinking" : speaking ? "speaking" : "idle";
  }, [thinking, speaking]);
  useEffect(() => {
    const node = canvas.current;
    if (!active || !node) return;
    const controller = new AbortController();
    const fail = () => {
      if (!controller.signal.aborted) setFailed(true);
    };
    const load = () =>
      import("@/lib/mascot")
        .then(async ({ animateMascot }) => {
          if (controller.signal.aborted) return;
          await animateMascot(
            node,
            controller.signal,
            () => mood.current,
            fail,
          );
          if (!controller.signal.aborted) setReady(true);
        })
        .catch((error) => {
          if (!controller.signal.aborted) {
            console.warn("Live2D unavailable", error);
            fail();
          }
        });
    const idle = typeof window.requestIdleCallback === "function";
    const job = idle
      ? window.requestIdleCallback(load, { timeout: 1200 })
      : window.setTimeout(load, 300);
    return () => {
      if (idle) window.cancelIdleCallback(job);
      else clearTimeout(job);
      controller.abort();
      setReady(false);
    };
  }, [active]);
  function fold(value: boolean) {
    setFolded(value);
    try {
      localStorage.setItem(storageKey, value ? "1" : "0");
    } catch {
      /* Storage can be disabled. */
    }
  }
  const label = thinking
    ? "正在思考…"
    : speaking
      ? "回答好啦"
      : reading
        ? "一起读文章"
        : "小潘助手";
  return (
    <>
      {active && (
        <div
          className={
            "companion " +
            (home ? "is-home " : "") +
            (open ? "is-chatting " : "") +
            (ready ? "is-ready " : "") +
            (reading ? "is-reading" : "")
          }
        >
          <div className="companion-controls">
            <button
              type="button"
              className="companion-actor"
              aria-label={
                !ready
                  ? "看板娘加载中"
                  : open
                    ? "小潘助手已展开"
                    : label === "小潘助手"
                      ? "打开小潘助手"
                      : "打开小潘助手，" + label
              }
              disabled={open || !ready}
              onClick={onOpen}
            >
              <canvas
                ref={canvas}
                width={480}
                height={480}
                aria-hidden="true"
              />
              <span className="companion-caption">{label}</span>
              <span className="companion-short" aria-hidden="true">
                小潘
              </span>
            </button>
            <button
              type="button"
              disabled={!ready}
              className="companion-fold"
              aria-label="收起看板娘"
              title="收起看板娘"
              onClick={() => fold(true)}
            >
              <Minus size={16} />
            </button>
          </div>
        </div>
      )}
      {(!active || !ready) && !open && (
        <div
          className={
            "station-bot fixed z-[950] items-center rounded-full shadow-lg " +
            (home ? "flex" : "hidden md:flex")
          }
        >
          <button
            className="flex min-h-11 items-center gap-2 rounded-full p-2 text-sm font-semibold"
            aria-label="打开小潘助手"
            onClick={onOpen}
          >
            <AssistantAvatar />
            {home && <span className="hidden pr-2 md:inline">小潘助手</span>}
          </button>
          {folded && largeScreen && !reduced && !failed && (
            <button
              className="grid size-11 place-items-center rounded-full"
              aria-label="展开看板娘"
              title="展开看板娘"
              onClick={() => fold(false)}
            >
              <Maximize2 size={16} />
            </button>
          )}
        </div>
      )}
    </>
  );
}
