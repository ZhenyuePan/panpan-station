import type { RefObject } from "react";
import { cn } from "@/lib/utils";
import type { HeroSources } from "@/lib/heroMedia";

// Flicker-free dual-clip video hero:
// - Intro mode (!skipIntro): pure white canvas matching fv-intro frame 0 (pure white),
//   no mismatched blue poster behind fv-intro, no opacity fade jump.
// - Explicit skip mode (skipIntro || reduced): fv-poster.webp (exact match for fv-loop
//   frame 0) sits behind fv-loop when the dive is explicitly bypassed.
// - Once loopOn is true, intro is hidden (invisible) so only one GPU video layer paints.
export default function VideoHero({
  reduced,
  onFailure,
  loopOn,
  skipIntro,
  sources,
  introRef,
  loopRef,
}: {
  reduced: boolean;
  onFailure: () => void;
  loopOn: boolean;
  skipIntro: boolean;
  sources: HeroSources;
  introRef: RefObject<HTMLVideoElement | null>;
  loopRef: RefObject<HTMLVideoElement | null>;
}) {
  return (
    <div
      className="absolute inset-0 z-0 overflow-hidden bg-white"
      aria-hidden="true"
    >
      {(reduced || skipIntro) && (
        <img
          src="/media/fv-poster.webp"
          alt=""
          width={1280}
          height={720}
          fetchPriority="high"
          className="station-poster absolute inset-0 z-0 h-full w-full object-cover"
        />
      )}
      {!reduced && (
        <>
          {!skipIntro && (
            <video
              ref={introRef}
              onError={onFailure}
              src={sources.intro}
              className={cn("p3r-video z-[1]", loopOn && "invisible")}
              muted
              playsInline
              preload="auto"
              tabIndex={-1}
            />
          )}
          <video
            ref={loopRef}
            onError={onFailure}
            src={sources.loop}
            className={cn(
              "p3r-video z-[2]",
              loopOn || skipIntro ? "visible" : "invisible",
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
  );
}
