import { DemoButton } from "./demo-button";

/** The no-account alternative below the sign-in and sign-up forms. */
export function DemoOption() {
  return (
    <div className="mt-6 border-t pt-6">
      <DemoButton variant="outline" className="w-full" />
      <p className="mt-2 text-center text-xs text-muted-foreground">
        No account needed. You get a private sample workspace.
      </p>
    </div>
  );
}
