import { ArrowUp, Eye, Github, Rss, Users } from "lucide-react";
import { navItems } from "./Navbar";
import { follow, sectionUrl } from "@/lib/routes";
import type { Section, SiteStats } from "@/types";

export default function Footer({
  onNavigate,
  stats,
}: {
  onNavigate: (s: Section) => void;
  stats?: SiteStats | null;
}) {
  return (
    <footer className="station-footer">
      <div className="station-wrap">
        <div className="footer-head">
          <a
            className="footer-mark"
            href="/"
            onClick={(e) => follow(e, () => onNavigate("home"))}
          >
            PANPAN STATION<b>.</b>
          </a>
          <nav aria-label="页脚导航">
            {navItems.map((n) => (
              <a
                key={n.id}
                href={sectionUrl(n.id)}
                onClick={(e) => follow(e, () => onNavigate(n.id))}
              >
                {n.label}
              </a>
            ))}
            <a
              href="/feed.xml"
              target="_blank"
              rel="noreferrer"
              title="订阅博客"
            >
              <Rss size={15} /> RSS
            </a>
            <a
              href="https://github.com/ZhenyuePan"
              target="_blank"
              rel="noreferrer"
            >
              <Github size={16} /> GitHub
            </a>
          </nav>
          <button
            type="button"
            aria-label="返回顶部"
            title="返回顶部"
            onClick={() => window.scrollTo({ top: 0 })}
          >
            <ArrowUp size={18} />
          </button>
        </div>
        <div className="footer-info">
          <p>
            © {new Date().getFullYear()} 潘潘的小站　
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noreferrer"
            >
              苏ICP备2026071666号
            </a>
          </p>
          {stats && (
            <p className="footer-count">
              <Users size={14} /> {stats.members.toLocaleString("zh-CN")} 位成员{" "}
              <Eye size={15} /> {stats.visits.toLocaleString("zh-CN")} 次访问
            </p>
          )}
        </div>
        <p className="footer-credit">
          首屏影像与主视觉源自 SEGA《女神异闻录3 Reload》及站点既有素材。看板娘{" "}
          <a
            href="https://github.com/Speykious/arch-chan"
            target="_blank"
            rel="noreferrer"
          >
            Arch-chan
          </a>{" "}
          by RavioliMavioli · CC0
        </p>
      </div>
    </footer>
  );
}
