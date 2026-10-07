/** @type {import('next').NextConfig} */

// Uploaded images are served by the API (NEXT_PUBLIC_IMAGE_DOMAIN).
const imageOrigin = process.env.NEXT_PUBLIC_IMAGE_DOMAIN
  ? new URL(process.env.NEXT_PUBLIC_IMAGE_DOMAIN)
  : null;

// Server-side API base (…/v1). Browser calls go to /api/v1 and are proxied
// here so the httpOnly session cookie stays first-party.
const apiBase = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

const nextConfig = {
  images: {
    remotePatterns: imageOrigin
      ? [
          {
            protocol: imageOrigin.protocol.replace(":", ""),
            hostname: imageOrigin.hostname,
            port: imageOrigin.port,
          },
        ]
      : [],
  },
  async rewrites() {
    return apiBase ? [{ source: "/api/v1/:path*", destination: `${apiBase}/:path*` }] : [];
  },
};

export default nextConfig;
