import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/sign-in", "/sign-up"].map((path) => ({ url: new URL(path, env.BETTER_AUTH_URL).href }));
}
