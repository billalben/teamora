import { type ArcjetDecision, type ArcjetNextRequest } from "@arcjet/next";
import { aj, ajByIp, detectBot, shield, slidingWindow } from "@/server/arcjet";
import { base } from "./base";

type SecurityRequest = Request | ArcjetNextRequest;

type SecurityClient = {
  protect(request: SecurityRequest, props: { userId: string }): Promise<ArcjetDecision>;
};

const perMinute = (max: number) => slidingWindow({ mode: "LIVE", interval: "1m", max });

/** Maps denials to typed errors. */
function getDenial(decision: ArcjetDecision) {
  if (!decision.isDenied()) return null;

  const { reason } = decision;

  if (reason.isRateLimit()) return { code: "RATE_LIMITER", message: "Access denied: Rate limit exceeded." } as const;
  if (reason.isBot()) return { code: "FORBIDDEN", message: "Access denied: Bot traffic is not allowed." } as const;
  if (reason.isShield()) return { code: "FORBIDDEN", message: "Access denied: Suspicious activity detected." } as const;

  return { code: "FORBIDDEN", message: "Access denied." } as const;
}

/** Turns an Arcjet client into a middleware for signed-in users. */
function createSecurityMiddleware(client: SecurityClient) {
  return base
    .$context<{ request: SecurityRequest; user: { id: string } }>()
    .middleware(async ({ context, next, errors }) => {
      const denial = getDenial(await client.protect(context.request, { userId: context.user.id }));

      if (denial) throw errors[denial.code]({ message: denial.message });

      return next();
    });
}

/** Baseline attack and bot protection. Combine with one of the rate limits below. */
export const standardSecurityMiddleware = createSecurityMiddleware(
  aj.withRule(shield({ mode: "LIVE" })).withRule(
    detectBot({
      mode: "LIVE",
      allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:MONITOR", "CATEGORY:PREVIEW"],
    })
  )
);

export const readSecurityMiddleware = createSecurityMiddleware(aj.withRule(perMinute(180)));

export const writeSecurityMiddleware = createSecurityMiddleware(aj.withRule(perMinute(50)));

/** For rare, expensive operations such as creating channels or managing members. */
export const heavyWriteSecurityMiddleware = createSecurityMiddleware(aj.withRule(perMinute(8)));

export const aiSecurityMiddleware = createSecurityMiddleware(
  aj
    .withRule(shield({ mode: "LIVE" }))
    .withRule(perMinute(6))
    .withRule(detectBot({ mode: "LIVE", allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:PREVIEW"] }))
);

const demoClient = ajByIp
  .withRule(shield({ mode: "LIVE" }))
  .withRule(detectBot({ mode: "LIVE", allow: [] }))
  .withRule(slidingWindow({ mode: "LIVE", interval: "10m", max: 5 }));

/** Starting a demo needs no account, so it is limited by IP address. */
export const demoSecurityMiddleware = base.middleware(async ({ context, next, errors }) => {
  const denial = getDenial(await demoClient.protect(context.request));

  if (denial) throw errors[denial.code]({ message: denial.message });

  return next();
});

const guestAiClient = ajByIp.withRule(slidingWindow({ mode: "LIVE", interval: "1h", max: 10 }));

/** Applies on top of `aiSecurityMiddleware`. Starting another demo doesn't reset it. */
export const guestAiSecurityMiddleware = base
  .$context<{ request: SecurityRequest; user: { isGuest: boolean } }>()
  .middleware(async ({ context, next, errors }) => {
    if (!context.user.isGuest) return next();

    if (getDenial(await guestAiClient.protect(context.request))) {
      throw errors.RATE_LIMITER({ message: "You've reached the demo's AI limit. Please try again in an hour." });
    }

    return next();
  });
