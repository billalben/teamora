import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth";

const handler = toNextJsHandler(auth);

/**
 * Workspace operations must go through the oRPC procedures, which add rate
 * limits and activity logging, so the plugin's own endpoints are not exposed.
 */
function handle(method: "GET" | "POST") {
  return (request: Request) => {
    if (new URL(request.url).pathname.startsWith("/api/auth/organization")) {
      return new Response("Not found", { status: 404 });
    }

    return handler[method](request);
  };
}

export const GET = handle("GET");
export const POST = handle("POST");
