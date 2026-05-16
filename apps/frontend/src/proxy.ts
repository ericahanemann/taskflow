import { type NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasToken = request.cookies.has("token");

  const isPublicPath = PUBLIC_PATHS.includes(pathname);

  // authenticated user visiting login/register - send to the app.
  if (hasToken && isPublicPath) {
    return NextResponse.redirect(new URL("/board", request.url));
  }

  // unauthenticated user visiting a protected route - send to login.
  if (!hasToken && !isPublicPath) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // run on all paths except Next.js internals, static assets, and API routes.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
