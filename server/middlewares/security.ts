import { type ArcjetDecision, type ArcjetNextRequest, sensitiveInfo } from "@arcjet/next";
import { KindeUser } from "@kinde-oss/kinde-auth-nextjs";
import { aj, detectBot, shield, slidingWindow } from "@/server/arcjet";
import { base } from "./base";

type SecurityClient = {
  protect(request: Request | ArcjetNextRequest, props: { userId: string }): Promise<ArcjetDecision>;
};

const perMinute = (max: number) => slidingWindow({ mode: "LIVE", interval: "1m", max });

const blockSensitiveInfo = () =>
  sensitiveInfo({ mode: "LIVE", allow: ["CREDIT_CARD_NUMBER", "EMAIL", "PHONE_NUMBER", "IP_ADDRESS"] });

/** Turns an Arcjet client into a middleware that maps denials to typed errors. */
function createSecurityMiddleware(client: SecurityClient) {
  return base
    .$context<{
      request: Request | ArcjetNextRequest;
      user: KindeUser<Record<string, unknown>>;
    }>()
    .middleware(async ({ context, next, errors }) => {
      const decision = await client.protect(context.request, { userId: context.user.id });

      if (!decision.isDenied()) {
        return next();
      }

      const { reason } = decision;

      if (reason.isRateLimit()) {
        throw errors.RATE_LIMITER({ message: "Access denied: Rate limit exceeded." });
      }

      if (reason.isSensitiveInfo()) {
        throw errors.BAD_REQUEST({ message: "Access denied: Sensitive information detected." });
      }

      if (reason.isBot()) {
        throw errors.FORBIDDEN({ message: "Access denied: Bot traffic is not allowed." });
      }

      if (reason.isShield()) {
        throw errors.FORBIDDEN({ message: "Access denied: Suspicious activity detected." });
      }

      throw errors.FORBIDDEN({ message: "Access denied." });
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
export const heavyWriteSecurityMiddleware = createSecurityMiddleware(
  aj.withRule(perMinute(8)).withRule(blockSensitiveInfo())
);

export const aiSecurityMiddleware = createSecurityMiddleware(
  aj
    .withRule(shield({ mode: "LIVE" }))
    .withRule(perMinute(6))
    .withRule(detectBot({ mode: "LIVE", allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:PREVIEW"] }))
    .withRule(blockSensitiveInfo())
);
