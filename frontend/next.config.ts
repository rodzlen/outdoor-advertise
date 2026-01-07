import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  htmlLimitedBots: /.*/,

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
}

export default nextConfig
