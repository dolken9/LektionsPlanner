"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MICROSOFT_LOGIN_ENABLED } from "@/lib/constants";

export type AuthState = { error?: string; message?: string } | undefined;

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

function translate(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Fel e-post eller lösenord.";
  if (m.includes("email not confirmed")) return "Du behöver bekräfta din e-postadress först. Kolla din inkorg.";
  if (m.includes("already registered")) return "Det finns redan ett konto med den e-postadressen.";
  if (m.includes("password")) return "Lösenordet måste vara minst 8 tecken.";
  if (m.includes("rate limit")) return "För många försök. Vänta en stund och försök igen.";
  if (m.includes("provider is not enabled") || m.includes("unsupported provider"))
    return "Microsoft-inloggning är inte aktiverad ännu. Logga in med e-post så länge.";
  return "Något gick fel. Försök igen.";
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Fyll i e-post och lösenord." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: translate(error.message) };
  redirect("/oversikt");
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!fullName || !email) return { error: "Fyll i namn och e-post." };
  if (password.length < 8) return { error: "Lösenordet måste vara minst 8 tecken." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${await siteUrl()}/auth/callback?next=/kom-igang`,
    },
  });
  if (error) return { error: translate(error.message) };
  if (data.session) redirect("/kom-igang");
  return { message: "Nästan klart! Vi har skickat ett mejl till dig. Klicka på länken i mejlet för att aktivera kontot." };
}

export async function signInWithMicrosoft(): Promise<AuthState> {
  if (!MICROSOFT_LOGIN_ENABLED) return { error: "Microsoft-inloggning är inte aktiverad." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "azure",
    options: {
      scopes: "email openid profile",
      redirectTo: `${await siteUrl()}/auth/callback`,
    },
  });
  if (error || !data.url) return { error: translate(error?.message ?? "") };
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/logga-in");
}
