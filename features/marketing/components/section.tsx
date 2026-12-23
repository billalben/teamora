import type { ReactNode } from "react";

type SectionProps = { id: string; title: string; description: string; children: ReactNode };

export function Section({ id, title, description, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto w-full max-w-6xl px-6 py-16 md:py-24">
      <div className="max-w-2xl">
        <h2 id={`${id}-title`} className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          {title}
        </h2>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">{description}</p>
      </div>

      <div className="mt-10 md:mt-14">{children}</div>
    </section>
  );
}
