/** @type {import('next').NextConfig} */
const nextConfig = {
  // Skip static generation for pages with database calls
  experimental: {
    isrMemoryCacheSize: 0,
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