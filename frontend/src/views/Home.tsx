import { useCallback, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  MessagesSquare,
  Sparkles,
} from "lucide-react";
import VideoHero, { type HomeMode } from "@/components/p3r/VideoHero";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";
import { ListingState } from "@/components/Listing";
import { entryUrl } from "@/lib/entries";
import { follow, type Navigate } from "@/lib/routes";
import type { SiteStats, Summary } from "@/types";

type Props = {
  mode: HomeMode;
  entries: Summary[];
  threads: Summary[];
  loading: boolean;
  forumLoading: boolean;
  loadError: string;
  forumError: string;
  onRetry: () => void;
  navigate: Navigate;
  openEntry: (id: string) => void;
  onChat: () => void;
  reduced: boolean;
  onRevealed: (v: boolean) => void;
  stats: SiteStats | null;
};

export default function Home({
  mode,
  entries,
  threads,
  loading,
  forumLoading,
  loadError,
  forumError,
  onRetry,
  navigate,
  openEntry,
  onChat,
  reduced,
  onRevealed,
  stats,
}: Props) {
  const [popular, setPopular] = useState(false);
  const [visible, setVisible] = useState(mode !== "welcome" || reduced);
  const reveal = useCallback(
    (value: boolean) => {
      setVisible(value);
      onRevealed(value);
    },
    [onRevealed],
  );
  const feed = useRef<HTMLDivElement>(null);
  const featured = useMemo(() => {
    const items = popular
      ? [...entries].sort(
          (a, b) => b.likes + b.replyCount - a.likes - a.replyCount,
        )
      : entries;
    return items.slice(0, 3);
  }, [entries, popular]);
  return (
    <>
      <main>
        <VideoHero
          mode={mode}
          reduced={reduced}
          navigate={navigate}
          onRevealed={reveal}
          onScroll={() => {
            if (feed.current)
              window.scrollTo({
                top:
                  feed.current.offsetTop - (window.innerWidth < 768 ? 60 : 68),
              });
          }}
        />
        <div
          id="home-feed"
          ref={feed}
          className="station-wrap home-feed"
          inert={!visible}
        >
          <aside className="home-rail">
            <section className="surface home-intro">
              <img
                src="/panpan-avatar.jpg"
                loading="lazy"
                width={68}
                height={68}
                alt=""
              />
              <h2>
                你好，我是潘潘<span>。</span>
              </h2>
              <p>
                喜欢把读过的源码和做过的实验写成笔记。最近在研究 AI
                推理引擎、缓存和分布式存储。
              </p>
              <a
                className="station-link"
                href="/about"
                onClick={(e) => follow(e, () => navigate("about"))}
              >
                关于我
                <ArrowUpRight size={16} />
              </a>
              <button className="station-link" onClick={onChat}>
                <Sparkles size={16} />
                问问小潘
              </button>
            </section>
            <section className="side-panel surface home-forum">
              <h2>
                <MessagesSquare />
                社区新话题
              </h2>
              <ListingState
                loading={forumLoading}
                error={forumError}
                retry={onRetry}
                empty={!threads.length}
                forum
              />
              {threads.slice(0, 3).map((thread) => (
                <a
                  key={thread.id}
                  href={entryUrl(thread.id)}
                  onClick={(e) => follow(e, () => openEntry(thread.id))}
                >
                  <strong>{thread.title}</strong>
                  <span>
                    {thread.author} ·{" "}
                    {thread.replyCount > 0
                      ? thread.replyCount + " 条回复"
                      : "等你来聊"}
                  </span>
                </a>
              ))}
              <a
                href="/forum"
                className="station-link"
                onClick={(e) => follow(e, () => navigate("forum"))}
              >
                进入社区
                <ArrowRight size={16} />
              </a>
            </section>
          </aside>
          <section className="listing-feed" aria-label="文章推荐">
            <div className="home-feed-head">
              <h2>
                技术手记<b>.</b>
              </h2>
              <div className="sort-options" role="group" aria-label="文章筛选">
                <button
                  aria-pressed={!popular}
                  onClick={() => setPopular(false)}
                >
                  最新发布
                </button>
                <button aria-pressed={popular} onClick={() => setPopular(true)}>
                  热门精选
                </button>
              </div>
            </div>
            <ListingState
              loading={loading}
              error={loadError}
              retry={onRetry}
              empty={!entries.length}
            />
            {featured.map((entry) => (
              <ArticleCard
                key={entry.id}
                entry={entry}
                onOpen={openEntry}
                onTag={(tag) => navigate("blog", { tag })}
              />
            ))}
            <a
              href="/blog"
              className="station-link home-all"
              onClick={(e) => follow(e, () => navigate("blog"))}
            >
              全部文章 <ArrowRight size={16} />
            </a>
          </section>
        </div>
      </main>
      {visible && <Footer onNavigate={navigate} stats={stats} />}
    </>
  );
}
