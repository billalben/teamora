import { ArcjetNextRequest } from "@arcjet/next";
import { os } from "@orpc/server";

export const base = os.$context<{ request: Request | ArcjetNextRequest }>().errors({
  RATE_LIMITER: {
    message: "Too many requests. Please try again later.",
  },
  BAD_REQUEST: {
    message: "Bad request. Please check your input and try again.",
  },
  NOT_FOUND: {
    message: "The requested resource was not found.",
  },
  FORBIDDEN: {
    message: "You do not have permission to access this resource.",
  },
  LIMIT_REACHED: {
    message: "You've reached your plan limit. Upgrade to continue.",
  },
  UNAUTHORIZED: {
    message: "You are not authorized to access this resource.",
  },
  INTERNAL_SERVER_ERROR: {
    message: "An unexpected error occurred. Please try again later.",
  },
});
