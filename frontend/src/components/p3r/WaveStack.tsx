import { cn } from "@/lib/utils";

export default function WaveStack({ className }: { className?: string }) {
  return (
    <div className={cn("p3r-waves", className)} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <img
          key={i}
          src={`/waves/wave-${i}.svg`}
          alt=""
          width={1920}
          height={200}
          decoding="async"
        />
      ))}
    </div>
  );
}
