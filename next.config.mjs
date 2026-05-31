/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // ESLint runs separately via `npm run lint`; don't block production builds
    ignoreDuringBuilds: true,
  },
  experimental: {
    // pdf-parse reads test files from disk at require-time; exclude from webpack bundling
    serverComponentsExternalPackages: ['pdf-parse'],
  },
};

export default nextConfig;
