"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { getDoctorApiBase } from "@/lib/api-base";

export default function PatientLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const base = getDoctorApiBase();
      const res = await fetch(`${base}/auth/patient/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        const msg =
          typeof data.message === "string"
            ? data.message
            : typeof data.detail === "string"
              ? data.detail
              : "Patient login failed.";
        throw new Error(msg);
      }
      const access = typeof data.accessToken === "string" ? data.accessToken : "";
      if (!access) throw new Error("No access token returned.");
      localStorage.setItem("accessToken", access);
      if (typeof data.refreshToken === "string") localStorage.setItem("refreshToken", data.refreshToken);
      localStorage.setItem("patientName", `${email.split("@")[0] || "Patient"}`.trim());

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

      router.push("/dashboard/patient");
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : "Patient login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#060b1d] text-slate-100">
      <div className="mx-auto flex max-w-4xl flex-col px-6 py-12">
        <Link href="/auth/patient/portal" className="mb-10 text-sm text-slate-300 hover:text-white">
          ← Back to Patient Portal
        </Link>
        <div className="rounded-3xl border border-slate-700/70 bg-slate-900/70 p-8 backdrop-blur">
          <p className="mb-3 text-sm uppercase tracking-[0.16em] text-sky-300">Patient Login</p>
          <h1 className="text-3xl md:text-4xl">Welcome back</h1>
          <form className="mt-8 space-y-4" onSubmit={onSubmit}>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Patient Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
                className="w-full rounded-xl border border-slate-600 bg-slate-950 px-4 py-3 outline-none ring-sky-400/50 transition focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-600 bg-slate-950 px-4 py-3 outline-none ring-sky-400/50 transition focus:ring-2"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-3 text-white transition hover:brightness-110 disabled:opacity-70"
            >
              {loading ? "Signing in..." : "Sign in as Patient"}
            </button>
            {message && (
              <p className={`text-sm ${isError ? "text-rose-300" : "text-emerald-300"}`}>{message}</p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
