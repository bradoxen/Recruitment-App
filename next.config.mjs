/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // pdf-parse reads test files from disk at require-time; exclude from webpack bundling
    serverComponentsExternalPackages: ['pdf-parse'],
  },
};

export default nextConfig;
