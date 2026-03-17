"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginContent() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard/home";
  const error = searchParams.get("error");

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-full max-w-sm space-y-8 p-8 bg-white rounded-2xl shadow-lg">
        {/* Logo / Brand */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-ph-blue rounded-2xl mx-auto flex items-center justify-center">
            <span className="text-white text-2xl font-bold">PH</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">PH-Hub</h1>
          <p className="text-sm text-slate-500">People Hearing — Staff Portal</p>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
            {error === "AccessDenied"
              ? "Access denied. Only @peoplehearing.com accounts are permitted."
              : "Sign-in failed. Please try again."}
          </div>
        )}

        {/* Sign In Button */}
        <button
          onClick={() => signIn("microsoft-entra-id", { callbackUrl })}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-ph-blue hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          <MicrosoftIcon />
          Sign in with Microsoft
        </button>

        <p className="text-center text-xs text-slate-400">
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
