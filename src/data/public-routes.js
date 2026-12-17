// Pages reachable without a session (kept free of UI imports: used by
// middleware.js, which runs on the edge).
export const publicRoutes = ["/", "/admin"];

// Path prefixes that are public (hosted lead forms: /f/<slug>).
export const publicPrefixes = ["/f/", "/approve/", "/consent/"];

export const isPublicPath = (pathname) =>
  publicRoutes.includes(pathname) || publicPrefixes.some((p) => pathname.startsWith(p));
