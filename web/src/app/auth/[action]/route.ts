import { type NextRequest, NextResponse } from "next/server";
import {
  clearCookie, completeSignIn, cookieName, endSession, readWebSession, refreshSession, saveSession,
  saveTransaction, signIn,
} from "@/lib/auth";
import { getAuthConfig } from "@/lib/auth-config";

type Context = { params: Promise<{ action: string }> };
const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

function go(url: URL) {
  return NextResponse.redirect(url, { status: 303, headers: noStore });
}

export async function GET(request: NextRequest, { params }: Context) {
  const { action } = await params;
  const config = getAuthConfig();
  if (!config) return new NextResponse("Sign-in is temporarily unavailable.", { status: 503, headers: noStore });
  try {
    if (action === "sign-in" || action === "register") {
      const start = await signIn(config, action === "register");
      const response = go(start.url);
      saveTransaction(response, config, start.transaction);
      return response;
    }
    if (action === "callback") {
      const session = await completeSignIn(config, request.nextUrl.search,
        request.cookies.get(cookieName(config, "transaction"))?.value);
      const response = go(new URL("/profile", config.site));
      saveSession(response, config, session);
      clearCookie(response, config, "transaction");
      return response;
    }
  } catch {
    const response = go(new URL("/profile?auth=failed", config.site));
    clearCookie(response, config, "transaction");
    return response;
  }
  return new NextResponse(null, { status: 404, headers: noStore });
}

export async function POST(request: NextRequest, { params }: Context) {
  const { action } = await params;
  const config = getAuthConfig();
  if (!config) return new NextResponse(null, { status: 503, headers: noStore });
  if (request.headers.get("origin") !== config.site.origin) {
    return new NextResponse(null, { status: 403, headers: noStore });
  }
  const current = await readWebSession(config);
  if (action === "refresh") {
    try {
      if (!current) return new NextResponse(null, { status: 401, headers: noStore });
      const session = await refreshSession(config, current);
      const response = new NextResponse(null, { status: 204, headers: noStore });
      saveSession(response, config, session);
      return response;
    } catch {
      const response = new NextResponse(null, { status: 401, headers: noStore });
      clearCookie(response, config, "session");
      return response;
    }
  }
  if (action === "logout") {
    const url = await endSession(config, current).catch(() => new URL("/profile?auth=logout", config.site));
    const response = NextResponse.json({ url: url.href }, { headers: noStore });
    clearCookie(response, config, "session");
    clearCookie(response, config, "transaction");
    return response;
  }
  return new NextResponse(null, { status: 404, headers: noStore });
}
