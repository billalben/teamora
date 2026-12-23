import { REPOSITORY_URL } from "@/features/marketing/lib/links";
import { Section } from "./section";

const decisions = [
  {
    title: "One rule decides who sees a channel",
    description:
      "Messages, search, realtime events and AI all ask the same access service. Tests try each of them as an outsider.",
  },
  {
    title: "The browser can't fake an event",
    description:
      "Only the server publishes messages. Sockets need a signed token for a single room, and losing access closes them at once.",
  },
  {
    title: "Fast without lying",
    description:
      "Your changes show immediately. If one fails, only that change is undone, and an unsent message is never lost.",
  },
  {
    title: "What AI writes is not trusted",
    description:
      "The model never writes a link. It gives a number, which the app matches to a real message, or removes.",
  },
];

const stack = [
  { name: "App", tools: "Next.js 16, React 19, TypeScript, Tailwind CSS" },
  { name: "API", tools: "oRPC, Zod, TanStack Query" },
  { name: "Data", tools: "PostgreSQL, Prisma 7" },
  { name: "Accounts", tools: "Better Auth" },
  { name: "Realtime", tools: "Cloudflare Durable Objects" },
  { name: "AI", tools: "Vercel AI SDK, OpenRouter" },
  { name: "Protection", tools: "Arcjet" },
  { name: "Tests", tools: "Vitest, with a real database and Worker" },
];

export function EngineeringSection() {
  return (
    <Section
      id="engineering"
      title="How it's built"
      description="Teamora is a portfolio project, built the way a production app should be. These are the decisions that shaped it."
    >
      <div className="grid gap-12 lg:grid-cols-[3fr_2fr] lg:gap-16">
        <ul className="grid gap-8 sm:grid-cols-2">
          {decisions.map(({ title, description }) => (
            <li key={title} className="border-t pt-4">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1.5 text-pretty text-muted-foreground">{description}</p>
            </li>
          ))}
        </ul>

        <div>
          <dl className="divide-y border-y">
            {stack.map(({ name, tools }) => (
              <div key={name} className="flex gap-4 py-2.5 text-sm">
                <dt className="w-24 shrink-0 text-muted-foreground">{name}</dt>
                <dd>{tools}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm">
            <a
              href={`${REPOSITORY_URL}#architecture`}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Read about the architecture
            </a>
          </p>
        </div>
      </div>
    </Section>
  );
}
