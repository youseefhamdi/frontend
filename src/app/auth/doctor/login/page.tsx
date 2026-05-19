"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useEffect } from "react";
import { getDoctorApiBase } from "@/lib/api-base";

export default function DoctorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const apiBase = getDoctorApiBase();
      const res = await fetch(`${apiBase}/auth/doctor/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json().catch(() => ({}))) as Record<string, any>;

      if (!res.ok) {
        const msg = data.message || data.detail || `Login failed (HTTP ${res.status})`;
        setIsError(true);
        setMessage(msg);
        setLoading(false);
        return;
      }

      if (data.requiresMfa && data.mfaToken) {
        sessionStorage.setItem("mfaToken", data.mfaToken);
        sessionStorage.setItem("mfaEmail", email.trim());
        router.push("/auth/doctor/mfa-verify");
        return;
      }

      const token = data.accessToken;
      if (!token) {
        setIsError(true);
        setMessage("Login succeeded but no access token was returned.");
        setLoading(false);
        return;
      }

      localStorage.setItem("accessToken", token);
      localStorage.setItem(
        "doctorName",
        typeof data.displayName === "string" ? data.displayName : email.split("@")[0] || "Doctor"
      );
      sessionStorage.setItem("gidaai_doctor_welcome", "1");
      if (data.profileComplete === false) {
        router.push("/auth/doctor/profile-completion");
      } else {
        router.push("/dashboard/doctor");
      }
    } catch (err: any) {
      setIsError(true);
      if (err?.message?.includes("fetch") || err?.message?.includes("Network")) {
        setMessage("Cannot connect to the server. Please check your connection.");
      } else {
        setMessage(err?.message || "An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505]">
      {/* Ambient Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 h-[900px] w-[900px] animate-[orbFloat1_35s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(196,168,130,0.10)_0%,rgba(196,168,130,0.03)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute -bottom-1/4 -right-1/4 h-[800px] w-[800px] animate-[orbFloat2_40s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(100,116,139,0.10)_0%,rgba(100,116,139,0.03)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.04)_0%,transparent_60%)] blur-[130px]" />
      </div>

      {/* Film Grain */}
      <div
        className="pointer-events-none fixed inset-0 z-50 opacity-[0.025]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "200px",
        }}
      />

      {/* Content */}
      <div
        className={`relative z-10 flex min-h-screen items-center justify-center px-4 py-12 transition-all duration-1000 ${
          mounted ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="w-full max-w-md">
          {/* Back Link */}
          <Link
            href="/"
            className="group mb-10 inline-flex items-center gap-2 text-sm font-medium text-[#6b7280] transition-all duration-300 hover:text-[#e5e7eb]"
          >
            <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1.5">←</span>
            <span>Back to Landing</span>
          </Link>

          {/* Card */}
          <div className="relative overflow-hidden rounded-[28px] border border-[#1f1f1f] bg-[#0a0a0a] p-px shadow-[0_40px_80px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.02)] transition-all duration-500 hover:border-[#2a2a2a]">
            <div className="relative rounded-[28px] bg-gradient-to-br from-[rgba(255,255,255,0.03)] to-transparent p-8">
              {/* Brand Mark */}
              <div className="mb-8 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#c4a882]/20 to-[#8b7355]/10 border border-[#c4a882]/20">
                  <Image src="/palestine-console-mark.svg" alt="" width={28} height={34} unoptimized />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c4a882]">Doctor Portal</p>
                  <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-[#e5e7eb]">Clinical Workspace</h1>
                </div>
              </div>

              <p className="mb-8 text-sm leading-relaxed text-[#9ca3af]">
                Secure access to surgical planning, patient cases, and 3D reconstruction tools.
              </p>

              <form onSubmit={onSubmit} className="space-y-5">
                <div>
                  <label htmlFor="doc-email" className="mb-1.5 block text-sm font-medium text-[#9ca3af]">
                    Doctor Email
                  </label>
                  <input
                    id="doc-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@hospital.com"
                    className="w-full rounded-xl border border-[#1f1f1f] bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] text-[14px] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="doc-password" className="block text-sm font-medium text-[#9ca3af]">
                      Password
                    </label>
                    <Link
                      href="/login/doctor/reset-password"
                      className="text-xs text-[#6b7280] transition-colors duration-200 hover:text-[#c4a882]"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="doc-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-[#1f1f1f] bg-[#0f0f0f] px-4 py-3 pr-12 text-sm text-[#e5e7eb] text-[14px] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] transition-colors hover:text-[#9ca3af]"
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12c1.292 2.974 4.3 5.148 8.066 5.378m3.592-.462A10.47 10.47 0 0022.066 12c-1.292-2.974-4.3-5.148-8.066-5.378M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      ) : (
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12c1.292 2.974 4.3 5.148 8.066 5.378m3.592-.462A10.47 10.47 0 0022.066 12c-1.292-2.974-4.3-5.148-8.066-5.378M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12c1.292 2.974 4.3 5.148 8.066 5.378m3.592-.462A10.47 10.47 0 0022.066 12c-1.292-2.974-4.3-5.148-8.066-5.378M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.48 10.48 0 0112 19c-4.478 0-8.268-2.943-9.543-7a10.48 10.48 0 011.688-3.175m3.84-3.66A10.481 10.481 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.48 10.48 0 01-2.065 3.66M9 9l3 3m0 0l3-3m-3 3V5" /></svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#c4a882] to-[#b8956f] px-6 py-3.5 text-sm font-semibold text-[#0a0a0a] shadow-[0_8px_30px_rgba(196,168,130,0.25)] transition-all duration-300 hover:shadow-[0_12px_40px_rgba(196,168,130,0.35)] active:scale-[0.98] disabled:opacity-60"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Authenticating…
                    </span>
                  ) : (
                    "Sign in to workspace"
                  )}
                </button>

                {message && (
                  <div
                    className={`rounded-xl border px-4 py-3 text-sm ${
                      isError
                        ? "border-red-900/30 bg-red-950/20 text-red-300"
                        : "border-emerald-900/30 bg-emerald-950/20 text-emerald-300"
                    }`}
                  >
                    {message}
                  </div>
                )}
              </form>

              {/* Divider */}
              <div className="my-6 flex items-center gap-4">
                <div className="h-px flex-1 bg-[#1f1f1f]" />
                <span className="text-xs text-[#4b5563]">or</span>
                <div className="h-px flex-1 bg-[#1f1f1f]" />
              </div>

              <p className="text-center text-sm text-[#6b7280]">
                No account yet?{" "}
                <Link
                  href="/auth/doctor/register"
                  className="font-medium text-[#c4a882] transition-colors duration-200 hover:text-[#d4b896]"
                >
                  Request access
                </Link>
              </p>

              <p className="mt-6 text-center text-[11px] text-[#374151]">
                API: {getDoctorApiBase() || "same origin"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
