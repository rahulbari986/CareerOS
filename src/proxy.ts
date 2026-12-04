import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "./auth.config";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  const email = req.auth?.user?.email;
  if (!email) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    const target = `${req.nextUrl.pathname}${req.nextUrl.search}`;
    if (target && target !== "/login") {
      loginUrl.searchParams.set("callbackUrl", target);
    }
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/skills/:path*",
    "/roadmap/:path*",
    "/learning/:path*",
    "/projects/:path*",
    "/opportunities/:path*",
    "/agent/:path*",
  ],
};
