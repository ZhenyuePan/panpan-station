import { ArrowUpRight, Github } from "lucide-react";
import { follow, type Navigate } from "@/lib/routes";

export default function AuthorCard({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <section className="author-card surface">
      <a
        className="author-photo"
        href="/about"
        onClick={(e) => follow(e, () => onNavigate("about"))}
        aria-label="关于潘潘"
      >
        <img alt="" src="/panpan-avatar.jpg" width={84} height={84} />
      </a>
      <h2>潘潘</h2>
      <p>
        最近在读推理引擎的源码，
        <br />
        也在琢磨分布式存储。
      </p>
      <div className="author-actions">
        <a href="/about" onClick={(e) => follow(e, () => onNavigate("about"))}>
          关于我 <ArrowUpRight size={15} />
        </a>
        <a
          href="https://github.com/ZhenyuePan"
          target="_blank"
          rel="noreferrer"
          aria-label="潘潘的 GitHub"
        >
          <Github size={17} />
        </a>
      </div>
    </section>
  );
}
