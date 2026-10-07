import { NextResponse } from "next/server";
import { publicRoutes } from "@/data/public-routes";

// Server-side guard: without a session cookie, protected pages redirect to
// the login page before rendering. Role/permission checks happen in the
// layout (client) and, authoritatively, in the API.
export function middleware(request) {
  const { pathname } = request.nextUrl;
  if (publicRoutes.includes(pathname)) return NextResponse.next();

  const hasSession = request.cookies.has("token") || request.cookies.has("refresh_token");
  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: skip API routes, Next internals and files with an extension.
  matcher: ["/((?!api/|_next/static|_next/image|favicon\\.ico|robots\\.txt|.*\\.[a-zA-Z0-9]+$).*)"],
};
