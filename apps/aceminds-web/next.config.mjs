/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // WebP static imports from src/assets resolve through Next's asset loader.
  images: { unoptimized: true },
}

export default nextConfig
