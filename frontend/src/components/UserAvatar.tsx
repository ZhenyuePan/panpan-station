import { useState } from "react";
import { cn } from "@/lib/utils";

const SIZES = {
  xs: "h-6 w-6 text-[11px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-20 w-20 text-2xl",
};

export default function UserAvatar({
  name,
  avatar,
  size = "sm",
  className,
}: {
  name?: string;
  avatar?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failed, setFailed] = useState("");
  const display = name?.trim() || "友";
  const src = avatar || (display === "潘潘" ? "/panpan-avatar.jpg" : "");

  if (src && src !== failed) {
    return (
      <img
        src={src}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(src)}
        alt=""
        className={cn(
          "shrink-0 rounded-full border border-gray-200 object-cover",
          SIZES[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-[#0052d9]",
        SIZES[size],
        className,
      )}
      aria-hidden="true"
    >
      {Array.from(display)[0]}
    </span>
  );
}
