import { cn } from "@/lib/utils";

export default function MiniBot({ large = false }: { large?: boolean }) {
  return (
    <span className={cn("mini-bot", large && "mini-bot-lg")} aria-hidden="true">
      <span className="mini-bot-head">
        <i />
        <i />
      </span>
    </span>
  );
}
