"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginContent() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard/home";
  const error = searchParams.get("error");

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{
        background: "radial-gradient(ellipse at 30% 40%, rgba(41,169,225,0.12) 0%, transparent 55%), radial-gradient(ellipse at 75% 70%, rgba(41,169,225,0.07) 0%, transparent 45%), linear-gradient(180deg, #0a111e 0%, #0d1829 100%)",
      }}
    >
      {/* Decorative blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div style={{ position: "absolute", top: "20%", left: "10%", width: 300, height: 300, borderRadius: "50%", background: "rgba(41,169,225,0.06)", filter: "blur(60px)" }} />
        <div style={{ position: "absolute", bottom: "20%", right: "10%", width: 400, height: 400, borderRadius: "50%", background: "rgba(41,169,225,0.04)", filter: "blur(80px)" }} />
      </div>

      <div
        className="relative w-full max-w-sm p-8 rounded-2xl"
        style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.04) 100%)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.1)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
      >
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4"
            style={{
              background: "linear-gradient(135deg, #29a9e1 0%, #1a8ac4 100%)",
              boxShadow: "0 8px 32px rgba(41,169,225,0.4)",
            }}
          >
            <span className="text-white text-2xl" style={{ fontFamily: "var(--font-poppins)", fontWeight: 700 }}>PH</span>
          </div>
          <h1
            className="text-2xl text-white mb-1"
            style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.03em" }}
          >
            PH-Hub
          </h1>
          <p className="text-sm text-slate-400" style={{ fontFamily: "var(--font-roboto)", fontWeight: 400 }}>
            People Hearing — Staff Portal
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            className="mb-6 rounded-xl p-3 text-sm text-red-300"
            style={{
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.2)",
              fontFamily: "var(--font-roboto)",
              fontWeight: 400,
            }}
          >
            {error === "AccessDenied"
              ? "Access denied. Only @peoplehearing.com accounts are permitted."
              : "Sign-in failed. Please try again."}
          </div>
        )}

        {/* Sign In Button */}
        <button
          onClick={() => signIn("microsoft-entra-id", { callbackUrl })}
          className="btn-ph w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl transition-all"
          style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.01em" }}
        >
          <MicrosoftIcon />
          Sign in with Microsoft
        </button>

        <p
          className="text-center text-xs text-slate-500 mt-5"
          style={{ fontFamily: "var(--font-roboto)", fontWeight: 400 }}
        >
          Only @peoplehearing.com accounts are permitted
        </p>
      </div>
    </div>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 21 21" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}
