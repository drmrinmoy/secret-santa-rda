// Static export: `npm run build` writes a plain website to ./out
// that GitHub Pages (or Vercel, Netlify, any static host) can serve.
// BASE_PATH is set by the GitHub Pages workflow, e.g. "/secret-santa-rda".
const basePath = process.env.BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
