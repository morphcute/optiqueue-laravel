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
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
          { key: "Content-Type", value: "application/json" },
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
