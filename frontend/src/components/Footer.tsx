import { Eye, Github, Users } from "lucide-react";
import { navItems } from "./Navbar";
import type { Section, SiteStats } from "@/types";

// One footer for every view (home included): same width, same centred
// alignment, no wave edge.
export default function Footer({
  onNavigate,
  stats,
}: {
  onNavigate: (s: Section) => void;
  stats?: SiteStats | null;
}) {
  return (
    <footer className="relative z-10 w-full border-t border-tide-200 bg-white text-center text-gray-600">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <nav
          className="mb-4 flex flex-wrap justify-center gap-x-6 gap-y-2"
          aria-label="页脚导航"
        >
          {navItems.map((n) => (
            <button
              key={n.id}
              onClick={() => onNavigate(n.id)}
              className="text-sm text-gray-600 transition-colors hover:text-electric"
            >
              {n.label}
            </button>
          ))}
          <a
            href="https://github.com/ZhenyuePan"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-sm text-gray-600 transition-colors hover:text-electric"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
        </nav>

        {stats && (
          <div className="mb-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#0089db]" />
              已有{" "}
              <strong className="font-semibold text-ink">
                {stats.members.toLocaleString("zh-CN")}
              </strong>{" "}
              位注册朋友
            </span>
            <span className="text-gray-300" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-[#0089db]" />
              累计访问{" "}
              <strong className="font-semibold text-ink">
                {stats.visits.toLocaleString("zh-CN")}
              </strong>{" "}
              次
            </span>
          </div>
        )}

        <div className="space-y-1.5 text-xs text-gray-500">
          <p>
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-electric"
            >
              苏ICP备2026071666号
            </a>
          </p>
          <p>© {new Date().getFullYear()} 潘潘的小站 · 保持好奇，持续折腾。</p>
          <p className="text-gray-400">
            首屏影像与主视觉源自 SEGA《女神异闻录3 Reload》及站点既有素材。
          </p>
        </div>
      </div>
    </footer>
  );
}
