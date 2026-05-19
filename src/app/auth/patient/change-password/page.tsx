"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { getDoctorApiBase } from "@/lib/api-base";

export default function PatientChangePasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const storedEmail = localStorage.getItem("patient_email_for_password_change");
    if (storedEmail) {
      setEmail(storedEmail);
    }
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    if (newPassword !== confirmPassword) {
      setIsError(true);
      setMessage("New passwords do not match.");
      setLoading(false);
      return;
    }
    if (newPassword.length < 8) {
      setIsError(true);
      setMessage("New password must be at least 8 characters.");
      setLoading(false);
      return;
    }

    try {
      const base = getDoctorApiBase();
      const res = await fetch(`${base}/auth/patient/change-password/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken") || ""}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        const msg =
          typeof data.message === "string"
            ? data.message
            : typeof data.detail === "string"
              ? data.detail
              : "Password change failed.";
        throw new Error(msg);
      }

      localStorage.removeItem("patient_email_for_password_change");
      setMessage("Password changed successfully. Redirecting...");
      setIsError(false);
      const next = (data as Record<string, unknown>).accountStatus === "pending" ? "/patient/pending" : "/dashboard/patient";
      setTimeout(() => router.push(next), 1200);
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : "Password change failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#060b1d] text-slate-100">
      <div className="mx-auto flex max-w-4xl flex-col px-6 py-12">
        <div className="rounded-3xl border border-slate-700/70 bg-slate-900/70 p-8 backdrop-blur">
          <p className="mb-3 text-sm uppercase tracking-[0.16em] text-sky-300">Security Required</p>
          <h1 className="text-3xl md:text-4xl">Change Your Password</h1>
          <p className="mt-2 text-slate-400">
            Your account was activated with a temporary password. For security, you must create a new password before continuing.
          </p>

          <form className="mt-8 space-y-4" onSubmit={onSubmit}>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Email</label>
              <input
                type="email"
                readOnly
                value={email}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-400 outline-none"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Current Password (Temporary)</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your temporary password from email"
                className="w-full rounded-xl border border-slate-600 bg-slate-950 px-4 py-3 outline-none ring-sky-400/50 transition focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-600 bg-slate-950 px-4 py-3 outline-none ring-sky-400/50 transition focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-xl border border-slate-600 bg-slate-950 px-4 py-3 outline-none ring-sky-400/50 transition focus:ring-2"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-3 text-white transition hover:brightness-110 disabled:opacity-70"
            >
              {loading ? "Updating password…" : "Update Password & Continue"}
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
