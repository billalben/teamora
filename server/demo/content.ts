import type { RichText } from "@/schemas/message";

/** Reserved for guests and sample teammates. `.invalid` never receives email. */
export const DEMO_EMAIL_DOMAIN = "demo.invalid";

export const SAMPLE_WORKSPACE_NAME = "Fernway";

/** Shared by every sample workspace. They have no password, so nobody can sign in as them. */
export const TEAMMATES = {
  maya: { name: "Maya Chen", role: "admin" },
  theo: { name: "Theo Martins", role: "member" },
  priya: { name: "Priya Nair", role: "member" },
  sam: { name: "Sam Okafor", role: "member" },
  lena: { name: "Lena Fischer", role: "member" },
} as const;

export type Teammate = keyof typeof TEAMMATES;

type SampleReply = {
  from: Teammate;
  minutesAgo: number;
  content: RichText;
  reactions?: Record<string, Teammate[]>;
};

export type SampleMessage = SampleReply & { replies?: SampleReply[]; isPinned?: boolean };

export type SampleChannel = {
  name: string;
  members: Teammate[];
  /** How many of the last messages the visitor hasn't read yet. */
  unread: number;
  messages: SampleMessage[];
};

/** Stands for the visitor in mentions, until the workspace is created for someone. */
export const VISITOR = { id: "demo-visitor", label: "You" };

const HOUR = 60;
const DAY = 24 * HOUR;
const EVERYONE = Object.keys(TEAMMATES) as Teammate[];

/** Text with `code`, **bold** and @you, which mentions the visitor. */
function inline(value: string) {
  return value
    .split(/(`[^`]+`|\*\*[^*]+\*\*|@you\b)/)
    .filter(Boolean)
    .map((part) => {
      if (part === "@you") return { type: "mention", attrs: VISITOR };
      if (part.startsWith("`")) return { type: "text", text: part.slice(1, -1), marks: [{ type: "code" }] };
      if (part.startsWith("**")) return { type: "text", text: part.slice(2, -2), marks: [{ type: "bold" }] };

      return { type: "text", text: part };
    });
}

const paragraph = (value: string) => ({ type: "paragraph", content: inline(value) });

const bullets = (...items: string[]) => ({
  type: "bulletList",
  content: items.map((item) => ({ type: "listItem", content: [paragraph(item)] })),
});

const code = (language: string, value: string) => ({
  type: "codeBlock",
  attrs: { language },
  content: [{ type: "text", text: value }],
});

/** Strings become paragraphs. */
const doc = (...blocks: (string | { type: string })[]): RichText => ({
  type: "doc",
  content: blocks.map((block) => (typeof block === "string" ? paragraph(block) : block)),
});

/** Where a new visitor lands: it has the liveliest thread. */
export const SAMPLE_START_CHANNEL = "launch-offline-mode";

/** A product team in the week before a launch. Messages are listed oldest first. */
export const SAMPLE_CHANNELS: SampleChannel[] = [
  {
    name: "general",
    members: EVERYONE,
    unread: 1,
    messages: [
      {
        from: "maya",
        minutesAgo: 3 * DAY + 5 * HOUR,
        isPinned: true,
        content: doc(
          "Morning all. Offline mode ships **next Tuesday**. Where things live this week:",
          bullets(
            "Launch plan and open decisions in `launch-offline-mode`",
            "Bugs and pull requests in `engineering`",
            "Screens and copy in `design`"
          )
        ),
        reactions: { "🚀": ["theo", "priya", "sam", "lena"], "👀": ["sam"] },
      },
      {
        from: "lena",
        minutesAgo: 2 * DAY + 6 * HOUR,
        content: doc(
          "A customer just told me they planned an entire hiking trip in Fernway, lost signal on day one, and wrote the rest on a napkin. They would like offline mode, please."
        ),
        reactions: { "😂": ["maya", "theo", "priya"], "❤️": ["sam"] },
        replies: [
          {
            from: "priya",
            minutesAgo: 2 * DAY + 6 * HOUR - 6,
            content: doc("Can we get a photo of the napkin for the launch post?"),
            reactions: { "💯": ["maya", "lena"] },
          },
          {
            from: "lena",
            minutesAgo: 2 * DAY + 5 * HOUR,
            content: doc("Asked. They said yes, and that the napkin has better version history than our beta."),
            reactions: { "😂": ["sam", "theo", "priya", "maya"] },
          },
        ],
      },
      {
        from: "sam",
        minutesAgo: DAY + 3 * HOUR,
        content: doc("I'm out Friday afternoon. Theo has the release checklist if anything comes up."),
        reactions: { "👍": ["maya", "theo"] },
      },
      {
        from: "maya",
        minutesAgo: 95,
        content: doc("Demo at 15:00 today. Bring whatever you have, rough edges welcome."),
        reactions: { "👍": ["priya", "lena", "sam"] },
      },
    ],
  },
  {
    name: SAMPLE_START_CHANNEL,
    members: EVERYONE,
    unread: 1,
    messages: [
      {
        from: "maya",
        minutesAgo: 2 * DAY + 4 * HOUR,
        isPinned: true,
        content: doc(
          "What still has to be true before we launch:",
          bullets(
            "Edits made offline sync without losing anything",
            "People can see when they are offline",
            "The help article is published",
            "We can turn it off without a deploy"
          )
        ),
        reactions: { "✅": ["theo", "sam"] },
      },
      {
        from: "theo",
        minutesAgo: DAY + 5 * HOUR,
        content: doc(
          "We need a decision on **conflicts**. If two people edit the same note while one is offline, do we keep the latest edit or keep both?"
        ),
        reactions: { "🤔": ["maya", "priya"] },
        replies: [
          {
            from: "sam",
            minutesAgo: DAY + 5 * HOUR - 12,
            content: doc(
              "Keeping the latest is simple, but it silently drops work. In the beta that happened in 14 of about 9,000 syncs."
            ),
          },
          {
            from: "lena",
            minutesAgo: DAY + 5 * HOUR - 20,
            content: doc(
              "Rare, but each of those 14 would be an angry ticket. Losing notes is the thing people never forgive."
            ),
            reactions: { "💯": ["priya", "maya"] },
          },
          {
            from: "priya",
            minutesAgo: DAY + 4 * HOUR,
            content: doc(
              'Keep both, then. I can add a small "2 versions" label on the note, and you pick one when you open it. No pop-up.'
            ),
            reactions: { "👍": ["theo", "sam", "lena"] },
          },
          {
            from: "theo",
            minutesAgo: DAY + 4 * HOUR - 15,
            content: doc("That's about a day of work. It fits if we move the export button to the next release."),
          },
          {
            from: "maya",
            minutesAgo: DAY + 3 * HOUR,
            content: doc(
              "Decided: **keep both versions**, and export moves to the next release. Theo builds it, Priya sends the label design today, Lena updates the help article."
            ),
            reactions: { "🎉": ["theo", "priya", "sam", "lena"] },
          },
        ],
      },
      {
        from: "lena",
        minutesAgo: 5 * HOUR,
        content: doc(
          'The help article draft is ready, @you can start reviewing it. I still need a screenshot of the "2 versions" label.'
        ),
        reactions: { "👀": ["priya"] },
        replies: [
          {
            from: "priya",
            minutesAgo: 4 * HOUR,
            content: doc("You'll have it right after the demo."),
          },
        ],
      },
      {
        from: "maya",
        minutesAgo: 40,
        content: doc("Three of four done. Only the off switch is left, and Sam is on it. We're on track for Tuesday."),
        reactions: { "🚀": ["theo", "lena"], "🤞": ["sam"] },
      },
    ],
  },
  {
    name: "engineering",
    members: ["maya", "theo", "sam"],
    unread: 6,
    messages: [
      {
        from: "sam",
        minutesAgo: DAY + 7 * HOUR,
        content: doc(
          "Found why some notes synced twice. We retried the request, but created a new ID on every attempt:",
          code(
            "typescript",
            `async function syncNote(note: Note) {
  return retry(() =>
    api.save({ ...note, requestId: crypto.randomUUID() })
  );
}`
          ),
          "Creating the ID once, outside `retry`, lets the server ignore the duplicates."
        ),
        reactions: { "🎯": ["theo", "maya"] },
        replies: [
          {
            from: "theo",
            minutesAgo: DAY + 7 * HOUR - 9,
            content: doc("Nice find. Can we add a test that fails the first request on purpose?"),
          },
          {
            from: "sam",
            minutesAgo: DAY + 6 * HOUR,
            content: doc(
              "Added:",
              code(
                "typescript",
                `it("saves once when the first attempt times out", async () => {
  server.failOnce("timeout");
  await syncNote(note);

  expect(await server.count(note.id)).toBe(1);
});`
              )
            ),
            reactions: { "✅": ["theo"] },
          },
        ],
      },
      {
        from: "theo",
        minutesAgo: 6 * HOUR,
        content: doc(
          "Opening the app with 5,000 offline notes took 2.4 seconds. This index brings it down to 180 ms:",
          code("sql", "CREATE INDEX notes_updated_idx\n  ON notes (workspace_id, updated_at DESC);")
        ),
        reactions: { "🔥": ["sam", "maya"], "👏": ["sam"] },
      },
      {
        from: "sam",
        minutesAgo: 70,
        content: doc(
          "The off switch is up for review. It checks `offline_mode_enabled` every minute, so we can turn the feature off without a deploy."
        ),
        reactions: { "👀": ["theo"] },
        replies: [
          {
            from: "theo",
            minutesAgo: 25,
            content: doc("Looking now. What happens to edits that haven't synced yet when we turn it off?"),
          },
        ],
      },
      {
        from: "theo",
        minutesAgo: 58,
        content: doc("Heads up: sync is stuck on staging. Edits made offline stay in the queue after you reconnect."),
        reactions: { "👀": ["sam", "maya"] },
      },
      {
        from: "sam",
        minutesAgo: 51,
        content: doc(
          "Found it. The retry timer stops when the tab goes to sleep and never starts again. Nothing is lost: a reload sends everything."
        ),
      },
      {
        from: "maya",
        minutesAgo: 44,
        content: doc("Does this block Tuesday?"),
      },
      {
        from: "sam",
        minutesAgo: 38,
        content: doc(
          "No. The fix is small: listen for `visibilitychange` and restart the timer. I'll open a pull request today.",
          "I would hold the **battery saver** work until after the launch, though. It touches the same code."
        ),
        reactions: { "👍": ["maya", "theo"] },
      },
      {
        from: "maya",
        minutesAgo: 31,
        content: doc("Agreed, battery saver moves to January. Theo, can you test the fix on a phone before we merge?"),
        reactions: { "✅": ["theo"] },
      },
    ],
  },
  {
    name: "design",
    members: ["maya", "priya", "lena"],
    unread: 1,
    messages: [
      {
        from: "priya",
        minutesAgo: 2 * DAY + 2 * HOUR,
        content: doc(
          "Two options for showing that you're offline:",
          bullets(
            '**A:** a thin bar at the top that says "Offline. Your changes are saved on this device."',
            "**B:** only a small icon next to your avatar"
          )
        ),
        reactions: { "🅰️": ["maya", "lena"] },
        replies: [
          {
            from: "lena",
            minutesAgo: 2 * DAY + HOUR,
            content: doc('A. The question I always get is "is my work saved?", and that bar answers it.'),
            reactions: { "💯": ["priya"] },
          },
          {
            from: "maya",
            minutesAgo: 2 * DAY,
            content: doc("Agreed, A. Let's hide it a few seconds after the connection is back."),
          },
        ],
      },
      {
        from: "priya",
        minutesAgo: 3 * HOUR,
        content: doc(
          'New empty state copy: "Nothing here yet. Write something, even without a connection." @you, thoughts?'
        ),
        reactions: { "❤️": ["lena", "maya"] },
      },
    ],
  },
  {
    name: "customer-feedback",
    members: ["maya", "priya", "lena"],
    unread: 0,
    messages: [
      {
        from: "lena",
        minutesAgo: DAY + 2 * HOUR,
        content: doc(
          "This week's top requests, from 63 conversations:",
          bullets(
            "Offline mode: 21, shipping Tuesday",
            "Export to PDF: 12, now in the next release",
            "Darker dark mode: 9"
          )
        ),
        reactions: { "🙏": ["maya", "priya"] },
      },
      {
        from: "lena",
        minutesAgo: 2 * HOUR,
        content: doc(
          'From a beta tester: "I wrote for two hours on a train and only noticed I was offline when I arrived."'
        ),
        reactions: { "🎉": ["maya", "priya"], "❤️": ["maya"] },
        replies: [
          {
            from: "maya",
            minutesAgo: 110,
            content: doc("That's the whole launch post, right there."),
            reactions: { "💯": ["lena", "priya"] },
          },
        ],
      },
    ],
  },
];
