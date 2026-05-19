"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";

const GOLD = "#c4a882";
const GOLD_DIM = "rgba(196,168,130,0.12)";
const BG_DEEP = "#050505";
const BG_CARD = "#0a0a0a";
const BG_ELEVATED = "#111111";
const BORDER_LIGHT = "rgba(255,255,255,0.06)";
const BORDER_MEDIUM = "rgba(255,255,255,0.09)";
const TEXT_HEADING = "#f0f0f0";
const TEXT_SECONDARY = "#a0a0a0";
const TEXT_MUTED = "#666666";
const ERROR = "#f87171";
const SUCCESS = "#34d399";

function IconEye({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7c.78 0 1.53-.09 2.24-.26" /><path d="m2 2 20 20" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke={GOLD} strokeWidth="3" />
      <path className="opacity-75" fill={GOLD} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function Alert({ type, children }: { type: "error" | "success" | "info"; children: React.ReactNode }) {
  const colors = {
    error: { border: "rgba(248,113,113,0.20)", bg: "rgba(248,113,113,0.06)", text: ERROR },
    success: { border: "rgba(52,211,153,0.20)", bg: "rgba(52,211,153,0.06)", text: SUCCESS },
    info: { border: BORDER_LIGHT, bg: BG_ELEVATED, text: TEXT_SECONDARY },
  };
  const c = colors[type];
  return (
    <div className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px]" style={{ borderColor: c.border, background: c.bg, color: c.text }}>
      {type === "error" && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6M9 9l6 6" /></svg>}
      {type === "success" && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>}
      {type === "info" && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>}
      <span className="leading-relaxed">{children}</span>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, placeholder, required = true, autoComplete, right, disabled }: {
  label: string; type?: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; autoComplete?: string; right?: React.ReactNode; disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold uppercase tracking-wider" style={{ color: TEXT_MUTED }}>{label}</label>
      <div className="flex items-center gap-2 rounded-xl border px-4 py-3 transition-all" style={{ borderColor: focused ? BORDER_MEDIUM : BORDER_LIGHT, background: focused ? BG_ELEVATED : BG_CARD, boxShadow: focused ? `0 0 0 3px ${GOLD_DIM}` : "none" }}>
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder={placeholder} required={required} autoComplete={autoComplete} disabled={disabled} className="min-w-0 flex-1 bg-transparent text-sm outline-none" style={{ color: TEXT_HEADING }} />
        {right}
      </div>
    </div>
  );
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: "error" | "success" | "info"; text: string } | null>(null);
  const [done, setDone] = useState(false);

  const apiBase = typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_API_URL || "") : "";

  function showAlert(type: "error" | "success" | "info", text: string) { setAlert({ type, text }); }
  function clearAlert() { setAlert(null); }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) { showAlert("error", "Passwords do not match."); return; }
    if (newPassword.length < 8) { showAlert("error", "Password must be at least 8 characters."); return; }
    setLoading(true); clearAlert();
    try {
      const res = await fetch(`${apiBase}/auth/doctor/reset-password/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Reset failed");
      showAlert("success", "Password reset successfully! You can now sign in.");
      setDone(true);
    } catch (err: any) {
      showAlert("error", err.message || "Reset failed.");
    } finally { setLoading(false); }
  }

  const cardStyles: React.CSSProperties = {
    background: BG_CARD,
    border: `1px solid ${BORDER_LIGHT}`,
    boxShadow: "0 40px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.02)",
  };

  return (
    <div className="relative z-10 w-full max-w-md">
      <div className="relative rounded-[28px] p-px" style={cardStyles}>
        <div className="relative rounded-[27px] p-8 md:p-10" style={{ background: BG_CARD }}>
          <div className="absolute left-6 right-6 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />

          <div className="mb-8">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: BG_ELEVATED, border: `1px solid ${BORDER_LIGHT}` }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: TEXT_MUTED }}>Doctor Portal</span>
            </div>
            <h1 className="text-[28px] font-semibold tracking-tight md:text-[32px]" style={{ color: TEXT_HEADING }}>
              {done ? "Password Updated" : "Create new password"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: TEXT_MUTED }}>
              {done ? "Your password has been reset. You can now sign in with your new credentials." : "Enter a new password for your account."}
            </p>
          </div>

          {alert && <div className="mb-5"><Alert type={alert.type}>{alert.text}</Alert></div>}

          {!done ? (
            <form onSubmit={onSubmit} className="space-y-5">
              <Field label="New password" type={showPassword ? "text" : "password"} value={newPassword} onChange={setNewPassword} placeholder="At least 8 characters" autoComplete="new-password" right={<button type="button" onClick={() => setShowPassword((s) => !s)} className="text-[#525252] transition-colors hover:text-[#a3a3a3]" tabIndex={-1}><IconEye open={showPassword} /></button>} />
              <Field label="Confirm password" type="password" value={confirmPassword} onChange={setConfirmPassword} placeholder="Repeat new password" autoComplete="new-password" />
              <button type="submit" disabled={loading} className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50" style={{ background: GOLD, color: "#000" }}>
                {loading ? <Spinner /> : "Reset password"}
              </button>
            </form>
          ) : (
            <Link href="/login/doctor" className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all" style={{ background: GOLD, color: "#000" }}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ConsoleResetPasswordPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12" style={{ background: BG_DEEP }}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 h-[700px] w-[700px] animate-[orbFloat1_30s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(196,168,130,0.07)_0%,transparent_60%)] blur-[120px]" />
        <div className="absolute -bottom-1/4 -right-1/4 h-[600px] w-[600px] animate-[orbFloat2_35s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.04)_0%,transparent_60%)] blur-[120px]" />
      </div>
      <div className="pointer-events-none fixed inset-0 z-50 opacity-[0.02]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`, backgroundSize: "200px" }} />

      <div className={`relative z-10 w-full max-w-md transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <Link href="/login/doctor" className="group mb-8 inline-flex items-center gap-2 text-sm" style={{ color: TEXT_MUTED }}>
          <span className="transition-transform duration-300 group-hover:-translate-x-1">&larr;</span>
          <span>Back to login</span>
        </Link>

        <Suspense fallback={
          <div className="flex h-64 items-center justify-center">
            <Spinner />
          </div>
        }>
          <ResetPasswordContent />
        </Suspense>

        <div className="mt-8 flex items-center justify-center gap-2 text-[11px]" style={{ color: TEXT_MUTED }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.971 11.971 0 0 1 12 2.25c6.627 0 12 5.373 12 12s-5.373 12-12 12-12-5.373-12-12 5.373-12 12-12z" /></svg>
          <span>Protected by gidaAI Encryption</span>
        </div>
      </div>

      <style jsx>{`
        @keyframes orbFloat1 { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(80px, 60px) scale(1.08); } }
        @keyframes orbFloat2 { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(-60px, -40px) scale(1.05); } }
      `}</style>
    </main>
  );
}
