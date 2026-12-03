/**
 * Dua mode build:
 * - Normal (`npm run build`): ada server + API AI (Vercel / server sendiri).
 * - GitHub Pages (`npm run build:pages`): situs statis, simulasi jalan di browser (mode offline).
 */
const isPages = process.env.GITHUB_PAGES === 'true';
const basePath = isPages ? process.env.NEXT_PUBLIC_BASE_PATH || '' : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(isPages && {
    output: 'export',
    basePath,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
  env: {
    NEXT_PUBLIC_STATIC: isPages ? '1' : '0',
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
