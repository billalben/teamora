import catchUpDark from "@/public/screenshots/catch-up-dark.webp";
import catchUpLight from "@/public/screenshots/catch-up-light.webp";
import { Screenshot } from "./screenshot";
import { Section } from "./section";

const uses = [
  {
    title: "Catch up on a channel",
    description: "Sums up everything since you last read, threads included. Each point links to its source.",
  },
  {
    title: "Summarize a thread",
    description: "Turns a long discussion into its decisions and next steps.",
  },
  {
    title: "Improve a draft",
    description: "Rewrites your message more clearly. You compare the two, then accept or decline.",
  },
];

export function AiSection() {
  return (
    <div className="border-y bg-muted/40">
      <Section
        id="ai"
        title="AI you can check"
        description="A summary is only useful if you can trust it. So every point in a catch-up leads back to what was actually said."
      >
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Screenshot
            light={catchUpLight}
            dark={catchUpDark}
            alt="A summary titled What you missed, where each point ends with numbered links to messages"
            sizes="(min-width: 1024px) 520px, 100vw"
          />

          <dl className="space-y-8">
            {uses.map(({ title, description }) => (
              <div key={title}>
                <dt className="text-lg font-semibold">{title}</dt>
                <dd className="mt-1.5 text-pretty text-muted-foreground">{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
    </div>
  );
}
