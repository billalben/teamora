import workspaceDark from "@/public/screenshots/workspace-dark.webp";
import workspaceLight from "@/public/screenshots/workspace-light.webp";
import { DemoActions } from "./demo-actions";
import { Screenshot } from "./screenshot";

export function HeroSection() {
  return (
    <section className="relative">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-160 bg-[radial-gradient(60%_60%_at_50%_30%,var(--color-primary),transparent)] opacity-10"
      />

      <div className="mx-auto w-full max-w-6xl px-6 pt-32 pb-8 md:pt-40">
        <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
          Team chat that tells you what you missed
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-pretty text-muted-foreground md:text-xl">
          Teamora is realtime messaging with channels, threads and search. Come back to a busy channel, and AI sums it
          up with links to the original messages.
        </p>

        <div className="mt-8">
          <DemoActions />
          <p className="mt-3 text-sm text-muted-foreground">
            The demo opens in one click, with your own private sample workspace. No account needed.
          </p>
        </div>

        <Screenshot
          light={workspaceLight}
          dark={workspaceDark}
          alt="A Teamora channel with a pinned message, reactions, a mention and a thread open beside it"
          sizes="(min-width: 1152px) 1104px, 100vw"
          isPriority
          className="mt-12 md:mt-16"
        />
      </div>
    </section>
  );
}
