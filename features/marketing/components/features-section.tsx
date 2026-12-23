import { AtSign, Bell, type LucideIcon, MessagesSquare, Pin, Radio, SquarePen } from "lucide-react";
import searchDark from "@/public/screenshots/search-dark.webp";
import searchLight from "@/public/screenshots/search-light.webp";
import { Screenshot } from "./screenshot";
import { Section } from "./section";

const features: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: MessagesSquare,
    title: "Channels and threads",
    description: "Side discussions stay in their thread. Any message or reply has a link you can share.",
  },
  {
    icon: Bell,
    title: "Unread, handled properly",
    description: "Counts update live, a line marks where you left off, and reading clears it in every tab.",
  },
  {
    icon: AtSign,
    title: "Mentions",
    description: "Type @ to name someone who can read the channel. An inbox takes them to the exact message.",
  },
  {
    icon: Radio,
    title: "Live presence and typing",
    description: "See who is online and who is writing, separately for each channel and thread.",
  },
  {
    icon: SquarePen,
    title: "A composer that keeps your words",
    description: "Formatting, code blocks and pasted images. Drafts are saved, and a failed message waits for a retry.",
  },
  {
    icon: Pin,
    title: "Pins and reactions",
    description: "Keep the important messages one click away, and answer the rest with an emoji.",
  },
];

export function FeaturesSection() {
  return (
    <Section
      id="features"
      title="Everything a small team needs to talk"
      description="Private channels, roles and invitations included. It works with a keyboard, on a phone, and in the dark."
    >
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h3 className="text-2xl font-semibold tracking-tight">Find anything with ⌘K</h3>
          <p className="mt-3 text-pretty text-muted-foreground">
            One box jumps to channels and people, searches every message and reply, and runs common actions. Results
            only come from channels you can open.
          </p>
        </div>
        <Screenshot
          light={searchLight}
          dark={searchDark}
          alt="Search results for the word offline, with matches highlighted in several channels"
          sizes="(min-width: 1024px) 520px, 100vw"
        />
      </div>

      <ul className="mt-16 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, description }) => (
          <li key={title}>
            <Icon aria-hidden className="size-5 text-primary" />
            <h3 className="mt-3 font-semibold">{title}</h3>
            <p className="mt-1.5 text-pretty text-muted-foreground">{description}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
