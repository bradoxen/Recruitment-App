/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdf-parse reads test files from disk at require-time; exclude from webpack bundling
  serverExternalPackages: ['pdf-parse'],
};

export default nextConfig;
