import { ArrowUpRight } from "lucide-react";
import PageBackdrop from "@/components/PageBackdrop";
import SectionHeading from "@/components/SectionHeading";
import type { Section } from "@/types";

const SKILLS = [
  "AI Infrastructure",
  "C++ / Go",
  "开源与源码",
  "Build in public",
];

export default function About({
  onNavigate,
}: {
  onNavigate: (s: Section) => void;
}) {
  return (
    <>
      <PageBackdrop image="/art/community.webp" />
      <div className="relative z-10 min-h-screen pb-24">
        <SectionHeading
          eyebrow="Behind the station"
          title="关于"
          subtitle="一个人，一间工作室，一些正在生长的想法。"
        />
        <main className="mx-auto max-w-3xl px-4">
          <div className="p3r-glass p3r-fade-in rounded-lg border border-white/60 p-8 shadow-xl sm:p-10">
            <div className="mb-8 flex flex-col items-center gap-4 text-center">
              <img
                src="/panpan-avatar.jpg"
                alt="潘潘的头像"
                width={125}
                height={125}
                className="h-[125px] w-[125px] rounded-full border-4 border-ink object-cover shadow-lg"
              />
              <div>
                <h2 className="text-2xl font-bold text-ink">潘潘</h2>
                <p className="p3r-display mt-2 text-[9px] text-ink/50">
                  Human behind the code
                </p>
              </div>
            </div>
            <div className="space-y-4 text-ink/80">
              <p>
                喜欢研究技术，也喜欢把想法变成能摸得到、用得上的东西。这个小站用来存放学习笔记、源码阅读记录和各种小实验。
              </p>
              <p>
                最近的探索围绕 AI
                推理、缓存和存储展开：vLLM、SGLang、Mooncake、CacheLib、Folly 和
                3FS。读源码的时候，我会把理解写下来，放在书架里。
              </p>
              <blockquote className="rounded-r-md border-l-[3px] border-water bg-tide-100 px-4 py-3 text-ink/70">
                保持好奇，把有意思的事一点点做出来。
              </blockquote>
            </div>
            <div className="mt-8">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-ink/60">
                正在折腾
              </h3>
              <ul className="flex flex-wrap gap-2">
                {SKILLS.map((s) => (
                  <li
                    key={s}
                    className="rounded-full border border-tide-300 bg-white/70 px-3 py-1 text-xs text-navy"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <button
              className="mt-10 inline-flex items-center gap-2 rounded-full bg-electric px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-hover"
              onClick={() => onNavigate("forum")}
            >
              来打个招呼 <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </main>
      </div>
    </>
  );
}
