// middleware.ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/register-login",
  "/register",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/verify-otp-password",
  "/model-test",
];

// Marketing / info pages — always reachable (logged in OR out), never redirected.
const INFO_ROUTES = ["/faq", "/about", "/blog", "/demo", "/docs"];

const PUBLIC_FILE =
  /\.(?:png|jpe?g|gif|webp|svg|ico|bmp|avif|mp3|wav|ogg|mp4|webm|txt|xml|json|js|css|map|woff2?|ttf|eot)$/i;

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("sw99_token")?.value;
  const { pathname } = request.nextUrl;

  // Never touch API or preflight.
  if (pathname.startsWith("/api") || request.method === "OPTIONS") {
    return NextResponse.next();
  }

  // Static / public assets always pass.
  if (
    pathname.startsWith("/_next/static") ||
    pathname.startsWith("/_next/image") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/icons") ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname.endsWith(".webmanifest") ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Info / marketing pages — no auth gate, no dashboard bounce.
  if (INFO_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }

  /* ────────── Installed Android app (TWA) opens straight to the app ──────────
     A Trusted Web Activity sends `X-Requested-With: <android-package>` on its
     navigations. A normal browser never does. So when the APK opens the site
     root, skip the marketing home: logged in -> dashboard, otherwise -> sign in.
     Regular web browsers keep landing on "/". */
  const requestedWith = request.headers.get("x-requested-with") || "";
  const isAndroidApp = requestedWith.startsWith("com.qxprofit");
  if (isAndroidApp && pathname === "/") {
    const url = request.nextUrl.clone();
    url.search = "";
    if (token) {
      url.pathname = "/dashboard";
    } else {
      url.pathname = "/register-login";
      url.searchParams.set("tab", "signin");
    }
    return NextResponse.redirect(url, 302);
  }

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  // No token on a private route -> send to the sign-in page.
  if (!token && !isPublicRoute) {
    // Non-GET: return 401 instead of redirecting (form/XHR safety).
    if (request.method !== "GET") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const url = request.nextUrl.clone();
    url.pathname = "/register-login";
    url.search = "";
    url.searchParams.set("tab", "signin");
    // Only remember a real in-app destination (avoid looping back to auth pages).
    if (pathname && pathname !== "/" && !PUBLIC_ROUTES.includes(pathname)) {
      url.searchParams.set("next", pathname);
    }
    // 303 forces the follow-up request to be a GET.
    return NextResponse.redirect(url, 303);
  }

  // Gate the root and every payment route before rendering or prefetching.
  // Forward only the session cookie to the fixed API origin, never the request host.
  if (pathname === "/deposit" || pathname.startsWith("/deposit/")) {
    const api = process.env.NODE_ENV === "development"
      ? "http://localhost:8000"
      : "https://qx-profit-878840149c63.herokuapp.com";
    try {
      const result = await fetch(api + "/api/v1/deposit-access", {
        headers: { cookie: "sw99_token=" + encodeURIComponent(token || "") },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (result.ok && (await result.json()).approved === true) {
        const response = NextResponse.next();
        response.headers.set("Cache-Control", "private, no-store");
        return response;
      }
      if (result.status === 403) {
        return NextResponse.redirect(new URL("/kyc", request.url));
      }
      if (result.status === 401) {
        return NextResponse.redirect(new URL("/register-login?tab=signin&next=/deposit", request.url));
      }
    } catch {
      // Never serve a payment page when approval cannot be verified.
    }
    return NextResponse.redirect(new URL("/kyc?check=unavailable", request.url));
  }

  // Logged in and visiting an auth page -> go to the dashboard. Home stays public.
  if (token && isPublicRoute && pathname !== "/") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|.*\\..*).*)",
  ],
};
