// Official P3R (asia.sega.com/p3r/cn/) minimal hero scroll cue:
// uppercase SCROLL micro-label + animated vertical hairline.
export default function ScrollCue({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="向下滚动，查看小站内容 SCROLL"
      className="hero-scroll group absolute bottom-0 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2.5 pb-0 pt-2 text-white/95 transition-opacity hover:opacity-100"
    >
      <span className="font-sans text-[11px] font-medium tracking-[0.28em] drop-shadow-[0_1px_8px_rgba(0,30,120,0.45)]">
        SCROLL
      </span>
      <span className="p3r-scroll-line" aria-hidden="true" />
    </button>
  );
}
