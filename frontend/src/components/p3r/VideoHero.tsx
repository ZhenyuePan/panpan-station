import type { RefObject } from "react";
import { cn } from "@/lib/utils";
import type { HeroSources } from "@/lib/heroMedia";

// Flicker-free dual-clip video hero:
// - Both clips use preload="auto" backed by RAM Blob URLs once preloaded.
// - No display:none toggling and no stale poster on the loop layer, so the
//   loop video cross-fades cleanly directly over the intro's last frame.
export default function VideoHero({
  reduced,
  shown,
  loopOn,
  skipIntro,
  sources,
  introRef,
  loopRef,
}: {
  reduced: boolean;
  shown: boolean;
  loopOn: boolean;
  skipIntro: boolean;
  sources: HeroSources;
  introRef: RefObject<HTMLVideoElement | null>;
  loopRef: RefObject<HTMLVideoElement | null>;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-0 overflow-hidden",
        shown ? "bg-[#0844c4]" : "bg-white",
      )}
      aria-hidden="true"
    >
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-500",
          shown ? "opacity-100" : "opacity-0",
        )}
      >
        {(reduced || !skipIntro) && (
          <img
            src="/media/fv-poster.webp"
            alt=""
            width={1280}
            height={720}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {!reduced && (
          <>
            {!skipIntro && (
              <video
                ref={introRef}
                src={sources.intro}
                className="p3r-video"
                muted
                playsInline
                preload="auto"
                tabIndex={-1}
              />
            )}
            <video
              ref={loopRef}
              src={sources.loop}
              className={cn(
                "p3r-video",
                loopOn || skipIntro ? "opacity-100" : "opacity-0",
              )}
              muted
              loop
              playsInline
              preload="auto"
              tabIndex={-1}
            />
          </>
        )}
      </div>
    </div>
  );
}
