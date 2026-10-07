// Server-only helpers for the httpOnly session cookies set by app/api/*.
// The browser never sees the tokens; requests reach the API through the
// /api/v1 rewrite (next.config.mjs) with the cookie attached.

export const TOKEN_COOKIE = "token";
export const REFRESH_COOKIE = "refresh_token";

// Server-side API origin + /v1, e.g. http://localhost:3001/v1
export const apiBase = () =>
  (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

const baseCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setSessionCookies(response, { token, expire_time, refresh_token }) {
  response.cookies.set(TOKEN_COOKIE, token, {
    ...baseCookie,
    ...(expire_time ? { expires: new Date(expire_time) } : {}),
  });
  if (refresh_token) {
    response.cookies.set(REFRESH_COOKIE, refresh_token, {
      ...baseCookie,
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

export function clearSessionCookies(response) {
  response.cookies.set(TOKEN_COOKIE, "", { ...baseCookie, maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { ...baseCookie, maxAge: 0 });
  return response;
}

export async function callApi(path, body) {
  const res = await fetch(`${apiBase()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
