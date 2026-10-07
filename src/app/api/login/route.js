import { NextResponse } from "next/server";
import { callApi, setSessionCookies } from "@/lib/session";

// POST { username, password, role? } -> sets session cookies, returns the user.
export async function POST(request) {
  const credentials = await request.json().catch(() => ({}));
  const { ok, status, data } = await callApi("/auth/login", credentials);
  if (!ok) return NextResponse.json(data, { status });

  const response = NextResponse.json({ status: true, user_data: data.user_data });
  return setSessionCookies(response, data);
}
