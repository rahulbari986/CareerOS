"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { CareerOSLogo } from "@/components/shared/CareerOSLogo";
import { Button } from "@/components/ui/button";

function GoogleGlyph() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function LoginContent() {
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode") === "signup" ? "signup" : "login";
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const authError = searchParams.get("error");
  const { data: session, status } = useSession();

  const [tab, setTab] = useState<"login" | "signup">(modeParam);
  const [submitting, setSubmitting] = useState(false);
  const [configStatus, setConfigStatus] = useState<{
    googleOAuthConfigured: boolean;
    mongoConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/config-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setConfigStatus(data);
      })
      .catch(() => {
        // Ignore diagnostic probe errors
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleGoogleAuth() {
    setSubmitting(true);
    try {
      await signIn("google", { callbackUrl });
    } catch {
      setSubmitting(false);
    }
  }

  return (
    <main
      id="main-content"
      className="min-h-screen flex flex-col justify-center bg-[#FAF9F3] text-[#12291E] px-4 py-12 relative overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 landing-grid-bg opacity-65"
      />

      <div className="relative z-10 mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F5D54] hover:text-[#144330] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <div className="inline-flex items-center gap-2">
            <CareerOSLogo size={26} />
            <span className="text-sm font-semibold text-[#12291E]">CareerOS</span>
          </div>
        </div>

        <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
          {/* Login / Sign Up Switcher */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 rounded-full border border-[#DCE5D5] bg-[#F3F6EE] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "login"}
              onClick={() => setTab("login")}
              className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                tab === "login"
                  ? "bg-[#144330] text-[#FAF9F3] shadow-xs"
                  : "text-[#4F5D54] hover:text-[#12291E]"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signup"}
              onClick={() => setTab("signup")}
              className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                tab === "signup"
                  ? "bg-[#144330] text-[#FAF9F3] shadow-xs"
                  : "text-[#4F5D54] hover:text-[#12291E]"
              }`}
            >
              Sign Up
            </button>
          </div>

          <header className="space-y-2 text-center">
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[#12291E]">
              {tab === "signup"
                ? "Create your CareerOS account"
                : "Sign in to CareerOS"}
            </h1>
            <p className="text-sm text-[#4F5D54]">
              {tab === "signup"
                ? "Authenticate with Google to start your private, email-synced career workspace."
                : "Continue with Google to load your personal skill gaps, roadmap, and applications."}
            </p>
          </header>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-600/30 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Google sign-in could not be completed ({authError}). Verify your
                OAuth credentials and redirect URI, then try again.
              </span>
            </div>
          )}

          {configStatus && !configStatus.googleOAuthConfigured && (
            <div className="rounded-xl border border-[#D77B58]/40 bg-[#FDF5F0] px-3.5 py-3 text-xs text-[#7D3A1F] space-y-1">
              <p className="font-semibold">
                Google OAuth setup pending in .env.local
              </p>
              <p className="leading-relaxed">
                Add <code className="font-mono">GOOGLE_CLIENT_ID</code>,{" "}
                <code className="font-mono">GOOGLE_CLIENT_SECRET</code>,{" "}
                <code className="font-mono">AUTH_SECRET</code>, and{" "}
                <code className="font-mono">MONGODB_URI</code> to{" "}
                <code className="font-mono">.env.local</code>, then authorize{" "}
                <code className="font-mono">/api/auth/callback/google</code> in
                Google Cloud Console.
              </p>
            </div>
          )}

          {status === "authenticated" && session?.user?.email ? (
            <div className="space-y-4 rounded-2xl border border-[#C6DFC0] bg-[#EDF6E6] p-4 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#144330]">
                <CheckCircle2 className="h-4 w-4" />
                Signed in as {session.user.email}
              </div>
              <Button variant="primary" pill asChild className="w-full h-11">
                <Link href={callbackUrl}>
                  Continue to Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <Button
                type="button"
                variant="outline"
                pill
                loading={submitting}
                disabled={
                  Boolean(
                    configStatus && !configStatus.googleOAuthConfigured
                  ) || status === "loading"
                }
                onClick={() => void handleGoogleAuth()}
                className="w-full h-12 text-sm font-semibold border-[#144330]/25 bg-white hover:bg-[#F5F8F0]"
              >
                <GoogleGlyph />
                {tab === "signup"
                  ? "Sign Up with Google"
                  : "Continue with Google"}
              </Button>

              <ul className="space-y-2 rounded-2xl border border-[#E6E5DC] bg-[#F8F9F4] p-4 text-xs text-[#4F5D54]">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#144330] shrink-0 mt-0.5" />
                  <span>
                    Every profile, roadmap, project, and chat is stored against
                    your verified Google email.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#144330] shrink-0 mt-0.5" />
                  <span>
                    Fresh accounts start completely blank until you enter your
                    own academic &amp; career details.
                  </span>
                </li>
              </ul>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F3] text-[#4F5D54]">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          <span className="text-sm">Loading authentication…</span>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
