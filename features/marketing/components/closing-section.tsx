import { DemoActions } from "./demo-actions";

export function ClosingSection() {
  return (
    <section aria-labelledby="closing-title" className="border-t bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="closing-title" className="text-2xl font-semibold tracking-tight md:text-3xl">
            See it for yourself
          </h2>
          <p className="mt-2 text-muted-foreground">
            Start in #engineering. Six unread messages are waiting to be summed up.
          </p>
        </div>
        <DemoActions />
      </div>
    </section>
  );
}
