import type { RefObject } from "react";
import { cn } from "@/lib/utils";

// Presentational permanent background; play/ended wiring lives in Home,
// mirroring the original index's video1/video2 refs.
export default function VideoHero({
  reduced,
  shown,
  loopOn,
  introRef,
  loopRef,
}: {
  reduced: boolean;
  shown: boolean;
  loopOn: boolean;
  introRef: RefObject<HTMLVideoElement | null>;
  loopRef: RefObject<HTMLVideoElement | null>;
}) {
  return (
    <div
      className="absolute inset-0 z-0 overflow-hidden bg-white"
      aria-hidden="true"
    >
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-500",
          shown ? "opacity-100" : "opacity-0",
        )}
      >
        <img
          src="/media/fv-poster.webp"
          alt=""
          width={1280}
          height={720}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {!reduced && (
          <>
            <video
              ref={introRef}
              className="p3r-video"
              muted
              playsInline
              preload="none"
              poster="/media/fv-poster.webp"
              tabIndex={-1}
            >
              <source src="/media/fv-intro.mp4" type="video/mp4" />
            </video>
            <video
              ref={loopRef}
              className={cn("p3r-video", loopOn ? "opacity-100" : "opacity-0")}
              style={{ display: loopOn ? "block" : "none" }}
              muted
              loop
              playsInline
              preload="none"
              poster="/media/fv-poster.webp"
              tabIndex={-1}
            >
              <source src="/media/fv-loop.mp4" type="video/mp4" />
            </video>
          </>
        )}
      </div>
    </div>
  );
}
