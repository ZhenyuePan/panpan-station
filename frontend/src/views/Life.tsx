import { ArrowLeft, LockKeyhole } from "lucide-react";
import { follow, type Navigate } from "@/lib/routes";

export default function Life({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <main className="life-archive">
      <div className="station-wrap">
        <p className="station-eyebrow">Life Archive</p>
        <h1>人生档案</h1>
        <p>
          <LockKeyhole size={17} />
          正在整理中
        </p>
        <p>这里会在合适的时候，成为一场可以慢慢走进去的游戏。</p>
        <a
          className="station-link"
          href="/"
          onClick={(e) => follow(e, () => onNavigate("home"))}
        >
          <ArrowLeft size={17} />
          回到首页
        </a>
      </div>
    </main>
  );
}
