import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/workspace", "/account", "/invite", "/api", "/rpc"] },
    sitemap: new URL("/sitemap.xml", env.BETTER_AUTH_URL).href,
  };
}
