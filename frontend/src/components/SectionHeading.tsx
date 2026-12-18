import type { ReactNode } from "react";

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="px-4 pb-10 pt-24 text-center sm:pt-28">
      <p className="p3r-display p3r-fade-in mb-5 text-[10px] text-white/80 drop-shadow-[0_1px_6px_rgba(4,18,46,0.8)]">
        {eyebrow}
      </p>
      <h1 className="text-white drop-shadow-md p3r-fade-in py-2 text-5xl font-bold sm:text-6xl md:text-7xl">
        {title}
      </h1>
      {subtitle && (
        <p className="p3r-fade-in-delay mx-auto mt-4 max-w-xl text-sm text-white drop-shadow-[0_1px_8px_rgba(4,18,46,0.9)] sm:text-base">
          {subtitle}
        </p>
      )}
      {actions && (
        <div className="p3r-fade-in-delay mt-8 flex flex-wrap justify-center gap-3">
          {actions}
        </div>
      )}
    </header>
  );
}
