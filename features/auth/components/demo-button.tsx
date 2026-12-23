"use client";

import type { ComponentProps } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { orpc } from "@/lib/orpc";
import { isRateLimitError } from "@/lib/query/client";

type DemoButtonProps = Omit<ComponentProps<typeof Button>, "type" | "onClick" | "disabled" | "children">;

/** Signs the visitor in as a guest with their own copy of the sample workspace. */
export function DemoButton(props: DemoButtonProps) {
  const start = useMutation(
    orpc.demo.start.mutationOptions({
      // A full load, so nothing cached for a previous user survives.
      onSuccess: ({ path }) => window.location.assign(path),
      onError: (error) => {
        if (!isRateLimitError(error)) toast.error(error.message);
      },
    })
  );
  const isStarting = start.isPending || start.isSuccess;

  return (
    <Button type="button" onClick={() => start.mutate({})} disabled={isStarting} {...props}>
      {isStarting ? "Preparing your demo…" : "Try the demo"}
    </Button>
  );
}
