"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useEffect } from "react";

import { getDoctorApiBase } from "@/lib/api-base";

export default function PatientLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    console.log("=== FORM SUBMISSION STARTED ===");
    console.log("Email:", email);
    console.log("Password length:", password.length);
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const apiBase = getDoctorApiBase();
      const url = `${apiBase}/auth/patient/login`;
      console.log("Attempting login to:", url);

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      console.log("Response status:", res.status);
      console.log("Response headers:", Object.fromEntries(res.headers.entries()));

      let data: any = {};
      try {
        data = await res.json();
        console.log("Response data:", JSON.stringify(data, null, 2));
      } catch (parseErr) {
        console.error("Failed to parse response JSON:", parseErr);
        setIsError(true);
        setMessage("Server returned invalid response format.");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const errorMsg = data.message || data.detail || JSON.stringify(data) || `Login failed (HTTP ${res.status})`;
        console.error("Login error:", errorMsg);
        console.error("Full error response:", JSON.stringify(data, null, 2));
        setIsError(true);
        setMessage(errorMsg);
        setLoading(false);
        return;
      }

      if (!data.accessToken) {
        console.error("No accessToken in response:", data);
        setIsError(true);
        setMessage("Server response missing accessToken.");
        setLoading(false);
        return;
      }

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("patientName", data.firstName || data.name || email.split("@")[0] || "Patient");

      // ── Password change required check ──
      if (data.passwordChangeRequired === true) {
        localStorage.setItem("patient_email_for_password_change", email);
        router.push("/auth/patient/change-password");
        return;
      }

      // ── Account status check ──
      if (data.accountStatus === "pending") {
        router.push("/patient/pending");
        return;
      }

      console.log("✓ Login successful, redirecting to dashboard");
      router.push("/dashboard/patient");
    } catch (err: any) {
      console.error("✗ Login error caught:", err);
      console.error("Error name:", err.name);
      console.error("Error message:", err.message);
      setIsError(true);

      if (err.message === "Failed to fetch" || err.message.includes("NetworkError")) {
        setMessage("Cannot connect to the server. Please check if the Django backend is running on http://127.0.0.1:8000");
      } else if (err.message.includes("401") || err.message.includes("403")) {
        setMessage("Invalid email or password. Please check your credentials.");
      } else {
        setMessage(err.message || "An unexpected error occurred during login.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505]">
      {/* Ambient Background - Monochrome Silver Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 h-[900px] w-[900px] animate-[orbFloat1_35s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(148,163,184,0.10)_0%,rgba(148,163,184,0.03)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute -bottom-1/4 -right-1/4 h-[800px] w-[800px] animate-[orbFloat2_40s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(203,213,225,0.08)_0%,rgba(203,213,225,0.02)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(226,232,240,0.06)_0%,transparent_60%)] blur-[130px]" />
      </div>

      {/* Film Grain Overlay */}
      <div className="pointer-events-none fixed inset-0 z-50 opacity-[0.025]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundSize: "200px",
      }} />

      {/* Content */}
      <div className={`relative z-10 flex min-h-screen items-center justify-center px-4 py-12 transition-all duration-1000 ${mounted ? "opacity-100" : "opacity-0"}`}>
        <div className="w-full max-w-md">
          {/* Back Link */}
          <Link
            href="/"
            className="group mb-10 inline-flex items-center gap-2 text-sm font-medium text-[#6b7280] transition-all duration-300 hover:text-[#e5e7eb]"
          >
            <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1.5">←</span>
            <span>Back to Landing</span>
          </Link>

          {/* Main Card */}
          <div className="group/card relative rounded-[28px] border border-[#1f1f1f] bg-[#0a0a0a] p-px shadow-[0_40px_80px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.02)] transition-all duration-500 hover:border-[#2a2a2a]">
            {/* Subtle gradient overlay */}
            <div className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-white/[0.03] via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover/card:opacity-100" />
            
            <div className="relative rounded-[27px] bg-[#080808] p-9 md:p-11">
              {/* Header */}
              <div className="mb-9">
                {/* Logo Mark */}
                <div className="mb-7 flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#262626] to-[#171717] ring-1 ring-white/[0.08] shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                    <svg className="h-5 w-5 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#737373]">Patient Portal</span>
                </div>

                <h1 className="text-[32px] font-semibold tracking-tight text-[#fafafa] md:text-[40px]">
                  Welcome back
                </h1>
                <p className="mt-3.5 text-sm leading-relaxed text-[#525252]">
                  Access your medical records, surgical plans, and AI-powered health insights.
                </p>
              </div>

              {/* Form */}
              <form className="space-y-5" onSubmit={onSubmit}>
                {/* Email Field */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-[#737373]">
                    Email Address
                  </label>
                  <div className={`relative rounded-xl border transition-all duration-300 ${
                    focusedField === "email"
                      ? "border-[#404040] bg-[#0f0f0f] shadow-[0_0_0_3px_rgba(115,115,115,0.08)]"
                      : "border-[#1a1a1a] bg-[#0d0d0d] hover:border-[#262626]"
                  }`}>
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                      <svg className={`h-4 w-4 transition-colors duration-300 ${
                        focusedField === "email" ? "text-[#a3a3a3]" : "text-[#525252]"
                      }`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                      </svg>
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="patient@example.com"
                      className="w-full rounded-xl border-none bg-transparent px-4 py-3.5 pl-11 text-sm text-[#e5e5e5] placeholder:text-[#404040] outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-[#737373]">
                    Password
                  </label>
                  <div className={`relative rounded-xl border transition-all duration-300 ${
                    focusedField === "password"
                      ? "border-[#404040] bg-[#0f0f0f] shadow-[0_0_0_3px_rgba(115,115,115,0.08)]"
                      : "border-[#1a1a1a] bg-[#0d0d0d] hover:border-[#262626]"
                  }`}>
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                      <svg className={`h-4 w-4 transition-colors duration-300 ${
                        focusedField === "password" ? "text-[#a3a3a3]" : "text-[#525252]"
                      }`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                      </svg>
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusedField("password")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border-none bg-transparent px-4 py-3.5 pl-11 pr-12 text-sm text-[#e5e5e5] placeholder:text-[#404040] outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#525252] transition-colors hover:text-[#a3a3a3]"
                    >
                      {showPassword ? (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.228 3.228m6.015 6.015l3.228 3.228M6.228 6.228L3 3m3.228 3.228l3.228 3.228m6.015 6.015l3.228 3.228M12 12h.008v.008H12V12z" />
                        </svg>
                      ) : (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group relative mt-7 flex h-[50px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#262626] to-[#404040] text-sm font-semibold text-[#fafafa] shadow-[0_8px_24px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:from-[#333333] hover:to-[#4a4a4a] hover:shadow-[0_12px_32px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] hover:scale-[1.015] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                >
                  {/* Button shine effect */}
                  <span className="absolute inset-0 overflow-hidden rounded-xl">
                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  </span>
                  
                  {loading ? (
                    <span className="flex items-center gap-2.5">
                      <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Signing in...</span>
                    </span>
                  ) : (
                    <span>Sign in to Portal</span>
                  )}
                </button>

                {/* Message Display */}
                {message && (
                  <div className={`mt-5 rounded-xl border p-4 text-sm backdrop-blur-sm transition-all duration-300 ${
                    isError
                      ? "border-[#404040] bg-[#1a1a1a]/50 text-[#d4d4d4]"
                      : "border-[#2a2a2a] bg-[#141414]/50 text-[#a3a3a3]"
                  }`}>
                    <div className="flex items-start gap-3">
                      {isError ? (
                        <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#737373]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                      ) : (
                        <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#737373]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      )}
                      <p className="font-medium">{message}</p>
                    </div>
                  </div>
                )}
              </form>

              {/* Footer Links */}
              <div className="mt-9 flex flex-col items-center gap-4 border-t border-[#1a1a1a] pt-7">
                <p className="text-sm text-[#525252]">
                  Don't have an account?{" "}
                  <Link href="/auth/patient/register" className="font-medium text-[#a3a3a3] transition-colors hover:text-[#d4d4d4] underline underline-offset-4 decoration-[#2a2a2a] hover:decoration-[#404040]">
                    Create one here
                  </Link>
                </p>
                <Link
                  href="/auth/patient/forgot-password"
                  className="text-xs text-[#404040] transition-colors hover:text-[#737373]"
                >
                  Forgot your password?
                </Link>
              </div>
            </div>
          </div>

          {/* Trust Badge */}
          <div className="mt-9 flex items-center justify-center gap-2 text-xs text-[#404040]">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.971 11.971 0 0112 2.25c6.627 0 12 5.373 12 12s-5.373 12-12 12-12-5.373-12-12 5.373-12 12-12z" />
            </svg>
            <span>Protected by gida AI Encryption</span>
          </div>
        </div>
      </div>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes orbFloat1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(160px, 100px) scale(1.12); }
          50% { transform: translate(60px, 180px) scale(0.95); }
          75% { transform: translate(120px, 60px) scale(1.05); }
        }
        @keyframes orbFloat2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(-140px, -80px) scale(1.08); }
          50% { transform: translate(-80px, -140px) scale(0.92); }
          75% { transform: translate(-50px, -50px) scale(1.03); }
        }
      `}</style>
    </main>
  );
}
