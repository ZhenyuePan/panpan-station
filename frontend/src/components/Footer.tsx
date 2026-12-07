import { Github } from "lucide-react";
import { navItems } from "./Navbar";
import type { Section } from "@/types";

// One footer for every view (home included): same width, same centred
// alignment, no wave edge.
export default function Footer({
  onNavigate,
}: {
  onNavigate: (s: Section) => void;
}) {
  return (
    <footer className="relative z-10 w-full border-t border-tide-200 bg-white text-center text-gray-600">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <nav
          className="mb-5 flex flex-wrap justify-center gap-x-6 gap-y-2"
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
