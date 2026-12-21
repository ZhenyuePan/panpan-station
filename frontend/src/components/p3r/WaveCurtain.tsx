import { useEffect, useRef } from "react";
import WaveStack from "./WaveStack";

export default function WaveCurtain({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      done.current();
    };
    const onEnd = (e: AnimationEvent) => {
      if (e.animationName === "p3r-down") finish();
    };
    node.addEventListener("animationend", onEnd);
    const safety = window.setTimeout(finish, 6000);
    return () => {
      node.removeEventListener("animationend", onEnd);
      window.clearTimeout(safety);
    };
  }, []);

  return (
    <div ref={ref} className="p3r-curtain" role="presentation">
      <WaveStack />
      <span className="wave-wordmark" aria-hidden>
        PANPAN STATION
      </span>
    </div>
  );
}
