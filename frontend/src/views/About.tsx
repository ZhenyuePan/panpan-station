import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Github,
  Layers3,
  MessageCircle,
  NotebookText,
  Server,
} from "lucide-react";
import Masthead from "@/components/Masthead";
import { entryUrl, formatDate } from "@/lib/entries";
import { follow, type Navigate } from "@/lib/routes";
import type { Summary } from "@/types";

const interests = [
  {
    icon: Layers3,
    title: "vLLM · SGLang",
    text: "一个请求要等多久，才能拿到第一个 token？",
  },
  {
    icon: Server,
    title: "Mooncake · CacheLib · 3FS",
    text: "一块缓存跨机器传输时，数据到底走了哪条路？",
  },
  {
    icon: Code2,
    title: "C++ · Folly",
    text: "一条任务从入队到被线程取走，中间发生了什么？",
  },
];

export default function About({
  onNavigate,
  entries,
  onOpen,
}: {
  onNavigate: Navigate;
  entries: Summary[];
  onOpen: (id: string) => void;
}) {
  const journal = entries.find((entry) => entry.id === "station-design");
  return (
    <main className="publication">
      <Masthead page="about" />
      <div className="station-wrap about-layout">
        <article className="surface about-bio">
          <img
            className="bio-avatar"
            src="/panpan-avatar.jpg"
            alt="潘潘"
            width="136"
            height="136"
          />
          <div>
            <h2>你好，我是潘潘。</h2>
            <p>
              我喜欢沿着一次请求读源码，看看它在哪儿排队，什么时候拿到内存，又在哪一步慢了下来。遇到解释不通的地方，就写个小实验。
            </p>
            <p>
              最近在看 AI
              推理引擎、缓存和分布式存储。这里收着我的阅读笔记、实验记录，也留着一些还没想明白的问题。
            </p>
            <div className="bio-actions">
              <a
                className="station-button"
                href="/forum"
                onClick={(e) => follow(e, () => onNavigate("forum"))}
              >
                <MessageCircle size={17} />
                来打个招呼
              </a>
              <a
                className="station-link"
                href="https://github.com/ZhenyuePan"
                target="_blank"
                rel="noreferrer"
              >
                <Github size={17} />
                GitHub
                <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
        </article>
        <section className="side-panel surface interests">
          <h2>最近在读</h2>
          {interests.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </section>
        <article className="surface about-project">
          <div className="station-cover" aria-hidden="true">
            <div>
              PANPAN
              <span>
                STATION<b>.</b>
              </span>
            </div>
          </div>
          <div>
            <h2>我在做的项目 · 潘潘的小站</h2>
            <p>
              写这个站时，我反复琢磨过一个很小的细节。从博客回来，还要再说一遍「你好」吗？最后我把问候留给第一次见面。再回来，直接一起跳进海里。
            </p>
            {journal && (
              <a
                className="station-link"
                href={entryUrl(journal.id)}
                onClick={(e) => follow(e, () => onOpen(journal.id))}
              >
                读建站手记 <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        </article>
        <section className="surface about-notes">
          <h2 className="rail-title">
            <NotebookText />
            最近的笔记
          </h2>
          {entries
            .filter((entry) => entry !== journal)
            .slice(0, 3)
            .map((entry) => (
              <a
                key={entry.id}
                href={entryUrl(entry.id)}
                onClick={(e) => follow(e, () => onOpen(entry.id))}
              >
                <time dateTime={entry.created}>
                  {formatDate(entry.created)}
                </time>
                <strong>{entry.title}</strong>
                <ArrowUpRight size={17} />
              </a>
            ))}
          <a
            className="station-link"
            href="/blog"
            onClick={(e) => follow(e, () => onNavigate("blog"))}
          >
            浏览全部文章 <ArrowRight size={15} />
          </a>
        </section>
        <a
          href="/life"
          className="life-invite"
          onClick={(e) => follow(e, () => onNavigate("life"))}
        >
          <span className="station-eyebrow">Life archive</span>
          <strong>
            人生档案 <ArrowUpRight size={18} />
          </strong>
          <span>整理中</span>
        </a>
      </div>
    </main>
  );
}
