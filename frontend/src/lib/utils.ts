import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function excerpt(body: string, length = 110) {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+(.+)$/gm, (_, h: string) =>
      /[。！？.!?]$/.test(h.trim()) ? h.trim() : `${h.trim()}。`,
    )
    .replace(/[#*>`_|~-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/。+/g, "。")
    .trim();
  return text.length > length ? text.slice(0, length) + "…" : text;
}
