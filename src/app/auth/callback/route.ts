import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

function normalizeNextPath(pathname: string | null) {
  if (!pathname || !pathname.startsWith("/")) {
    return "/";
  }

  return pathname;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = normalizeNextPath(requestUrl.searchParams.get("next"));

  if (!code) {
    const authUrl = new URL("/auth", request.url);
    authUrl.searchParams.set("message", "Codul de autentificare lipseste.");
    return NextResponse.redirect(authUrl);
  }

  const response = NextResponse.redirect(new URL(nextPath, request.url));

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const authUrl = new URL("/auth", request.url);
    authUrl.searchParams.set("message", "Autentificarea a esuat. Incearca din nou.");
    return NextResponse.redirect(authUrl);
  }

  return response;
}
