import { cn } from "@/lib/utils";

export default function WaveCrest({
  className,
  fill = "#ffffff",
  flip = false,
}: {
  className?: string;
  fill?: string;
  flip?: boolean;
}) {
  return (
    <svg
      className={cn("block h-full w-full", flip && "rotate-180", className)}
      viewBox="0 0 1920 124.74"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill={fill}
        transform="translate(0 -0.888)"
        d="M1920,9.537 s-247.678,53.14 -530.6,53.14 C1019.47,62.678 1019.47,.888 649.537,.888 C312.453,.888 282.509,52.187 0,61.3 v64.326 H1920 v0"
      />
    </svg>
  );
}
