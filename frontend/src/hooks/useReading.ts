import { useEffect, useRef, useState, type RefObject } from "react";
import type { HeadingItem } from "@/components/ArticleMarkdown";

export function useReading(
  body: RefObject<HTMLElement | null>,
  headings: HeadingItem[],
) {
  const [progress, setProgress] = useState(0);
  const [activeId, setActive] = useState("");
  const toc = useRef<HTMLElement>(null);

  useEffect(() => {
    const article = body.current;
    if (!article) return;
    let frame = 0;
    let end = 0;
    let tops: number[] = [];
    function update() {
      frame = 0;
      const y = window.scrollY;
      setProgress(
        end <= 0 ? 100 : Math.round(100 * Math.min(1, Math.max(0, y / end))),
      );
      let index = 0;
      while (index + 1 < tops.length && tops[index + 1] <= y + 115) index++;
      setActive(headings[index]?.id || "");
    }
    function measure() {
      if (!article) return;
      // Reaching the last line of prose completes the article. Replies,
      // related posts, and the footer do not contribute to reading progress.
      end =
        article.getBoundingClientRect().bottom +
        window.scrollY -
        window.innerHeight +
        48;
      tops = headings.map(
        (h) =>
          (document.getElementById(h.id)?.getBoundingClientRect().top || 0) +
          window.scrollY,
      );
      update();
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(article);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
    };
  }, [body, headings]);
  useEffect(() => {
    const menu = toc.current;
    const active = menu?.querySelector<HTMLElement>(
      '[aria-current="location"]',
    );
    if (!menu || !active) return;
    const row = active.getBoundingClientRect(),
      box = menu.getBoundingClientRect();
    if (row.top < box.top || row.bottom > box.bottom)
      menu.scrollTop += row.top - box.top - menu.clientHeight / 3;
  }, [activeId]);
  return { progress, activeId, toc };
}
