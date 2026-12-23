"use client";

import { useState } from "react";
import {
  createQueryClient,
  isRateLimitError,
  isUnauthorizedError,
  type QueryClientErrorHandler,
} from "@/lib/query/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";

const handleQueryError: QueryClientErrorHandler = (error) => {
  if (isRateLimitError(error)) {
    toast.error("You're doing that too fast. Please wait a moment and try again.", {
      id: "rate-limit",
    });
  }

  // The session expired while the app was open.
  if (typeof window !== "undefined" && isUnauthorizedError(error)) {
    const redirect = encodeURIComponent(`${window.location.pathname}${window.location.search}`);

    window.location.assign(`/sign-in?redirect=${redirect}`);
  }
};

export function Providers(props: { children: React.ReactNode }) {
  const [queryClient] = useState(() => createQueryClient(handleQueryError));

  return <QueryClientProvider client={queryClient}>{props.children}</QueryClientProvider>;
}
