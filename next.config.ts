/** @type {import('next').NextConfig} */
const nextConfig = {
  // Skip linting during production builds
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  // Skip type checking during builds (optional)
  typescript: {
    ignoreBuildErrors: false, // Keep this false to catch real errors
  },
  
  // Configure for production
  reactStrictMode: true,
  
  // Image optimization for Cloudinary
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },

  // API headers
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/json' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;