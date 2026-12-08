import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** Tar emot användaren efter Microsoft-inloggning eller klick på bekräftelselänk i mejl. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/oversikt";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/oversikt";

  const supabase = await createClient();
  let ok = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  }

  if (!ok) return NextResponse.redirect(`${origin}/auth/fel`);

  // Nya användare får välja ämnen först.
  const { data: profile } = await supabase.from("profiles").select("onboarded").maybeSingle();
  const target = profile && !profile.onboarded ? "/kom-igang" : next;
  return NextResponse.redirect(`${origin}${target}`);
}
