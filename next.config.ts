// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Warning: allows production builds to succeed even with ESLint errors.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
