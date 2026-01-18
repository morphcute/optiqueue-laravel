/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow builds to succeed even if lint warnings exist
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Keep type checking enabled (recommended for production)
  typescript: {
    ignoreBuildErrors: false,
  },

  // Enable React strict mode
  reactStrictMode: true,

  // Image optimization (Cloudinary compatible on Vercel & Netlify)
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },

  // Prevent caching on API routes (important for queue systems)
  // FIXED: Exclude SSE endpoints from JSON content-type header
  async headers() {
    return [
      {
        // Match all API routes EXCEPT call-events (SSE endpoint)
        source: "/api/((?!.*/call-events).*)",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
          { key: "Content-Type", value: "application/json" },
        ],
      },
      {
        // SSE endpoints should have no-cache but NOT force JSON content-type
        source: "/api/:path*/call-events",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-transform" },
          { key: "X-Accel-Buffering", value: "no" },
        ],
      },
    ];
  },

  // IMPORTANT:
  // - DO NOT add `output: "export"`
  // - DO NOT force `runtime: "edge"`
  // These will break compatibility between Netlify & Vercel
};

export default nextConfig;