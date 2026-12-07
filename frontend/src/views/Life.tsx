import { ChevronLeft } from "lucide-react";
import PageBackdrop from "@/components/PageBackdrop";
import type { Section } from "@/types";

export default function Life({
  onNavigate,
}: {
  onNavigate: (s: Section) => void;
}) {
  return (
    <>
      <PageBackdrop image="/art/linboli.webp" />
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-24">
        <div className="p3r-glass w-full max-w-xl rounded-lg border border-white/60 p-10 text-center shadow-xl">
          <p className="p3r-display mb-6 text-[10px] text-electric">
            Archive 00 / Sealed
          </p>
          <h1 className="text-3xl font-bold text-ink">人生档案正在整理</h1>
          <p className="mt-4 text-ink/75">
            这里会在合适的时候，成为一场可以慢慢走进去的游戏。
          </p>
          <p className="p3r-display mt-6 text-[9px] text-ink/45">
            Under construction
          </p>
          <button
            className="mt-8 inline-flex items-center gap-1 rounded-md border border-tide-300 px-4 py-2 text-sm text-navy transition-colors hover:bg-tide-100"
            onClick={() => onNavigate("home")}
          >
            <ChevronLeft className="h-4 w-4" />
            回到首页
          </button>
        </div>
      </div>
    </>
  );
}
