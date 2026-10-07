const config = {
  // Same-origin proxy to the API (next.config.mjs rewrites), so the httpOnly
  // session cookie is sent with every request.
  api_base: "/api/v1",
  file_base: process.env.NEXT_PUBLIC_IMAGE_DOMAIN,
};

export default config;
