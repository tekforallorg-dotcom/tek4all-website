import type { ReactNode } from "react";

interface SectionHeadingProps {
  title: string;
  lede?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  action?: ReactNode;
}

export function SectionHeading({ title, lede, align = "left", tone = "light", action }: SectionHeadingProps) {
  const dark = tone === "dark";
  return (
    <div
      className={`mb-12 flex flex-col gap-6 md:mb-14 ${
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"
      }`}
    >
      <div className="max-w-2xl">
        <h2 className={`text-3xl font-bold tracking-tight md:text-[2.6rem] ${dark ? "text-white" : "text-graphite"}`}>{title}</h2>
        {lede && <p className={`mt-4 text-lg leading-relaxed ${dark ? "text-white/70" : "text-dark-steel"}`}>{lede}</p>}
      </div>
      {action}
    </div>
  );
}
