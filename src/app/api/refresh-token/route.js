import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { REFRESH_COOKIE, callApi, clearSessionCookies, setSessionCookies } from "@/lib/session";

// Exchanges the refresh cookie for a new access token (and rotated refresh).
export async function POST() {
  const refreshToken = cookies().get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return clearSessionCookies(NextResponse.json({ status: false }, { status: 401 }));
  }
  const { ok, data } = await callApi("/auth/refresh", { refresh_token: refreshToken });
  if (!ok) return clearSessionCookies(NextResponse.json({ status: false }, { status: 401 }));
  return setSessionCookies(NextResponse.json({ status: true }), data);
}
