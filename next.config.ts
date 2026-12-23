import "./lib/env";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // The sharper setting is for screenshots, which are full of small text.
    qualities: [75, 85],
  },
};

export default nextConfig;
