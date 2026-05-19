"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { forceLogoutAndRedirect } from "@/lib/auth-cookie";

export default function PatientPendingPage() {
  const router = useRouter();
  const [name, setName] = useState("Patient");
  const [email, setEmail] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      router.replace("/login/patient");
      return;
    }
    const storedName = localStorage.getItem("patientName") || "Patient";
    setName(storedName);

    try {
      const parts = token.split(".");
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1]));
        if (payload.email) setEmail(payload.email);
      }
    } catch {
      // ignore
    }
  }, [router]);

  async function checkStatus() {
    setChecking(true);
    try {
      const token = localStorage.getItem("accessToken");
      const res = await fetch("/medical/patient/dashboard/", {
        headers: { Authorization: `Bearer ${token || ""}` },
      });
      if (res.status === 401) {
        forceLogoutAndRedirect("/login/patient");
        return;
      }
      if (res.ok) {
        router.push("/dashboard/patient");
      } else {
        setChecking(false);
      }
    } catch {
      setChecking(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505]">
      {/* Ambient Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 h-[900px] w-[900px] animate-[orbFloat1_35s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(148,163,184,0.10)_0%,rgba(148,163,184,0.03)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute -bottom-1/4 -right-1/4 h-[800px] w-[800px] animate-[orbFloat2_40s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(203,213,225,0.08)_0%,rgba(203,213,225,0.02)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(226,232,240,0.06)_0%,transparent_60%)] blur-[130px]" />
      </div>

      <div className="pointer-events-none fixed inset-0 z-50 opacity-[0.025]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundSize: "200px",
      }} />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="relative rounded-[28px] border border-[#1f1f1f] bg-[#0a0a0a] p-px shadow-[0_40px_80px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.02)]">
            <div className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-white/[0.03] via-transparent to-transparent" />
            <div className="relative rounded-[27px] bg-[#080808] p-9 md:p-11">
              <div className="mb-8 flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#262626] to-[#171717] ring-1 ring-white/[0.08] shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                  <svg className="h-5 w-5 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                  </svg>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#737373]">Patient Portal</span>
              </div>

              <h1 className="text-[28px] font-semibold tracking-tight text-[#fafafa] md:text-[32px]">
                Hi, {name}
              </h1>
              <p className="mt-3.5 text-sm leading-relaxed text-[#525252]">
                Your account is currently <strong className="text-[#d4d4d4]">awaiting admin approval</strong>.
                Your care team is reviewing your enrollment and you will receive full portal access shortly.
              </p>

              {email && (
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#1a1a1a] bg-[#0d0d0d] px-4 py-3">
                  <svg className="h-4 w-4 text-[#525252]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                  <span className="text-sm text-[#a3a3a3]">{email}</span>
                </div>
              )}

              <div className="mt-8 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => void checkStatus()}
                  disabled={checking}
                  className="group relative flex h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#262626] to-[#404040] text-sm font-semibold text-[#fafafa] shadow-[0_8px_24px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:from-[#333333] hover:to-[#4a4a4a] hover:shadow-[0_12px_32px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {checking ? (
                    <span className="flex items-center gap-2.5">
                      <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Checking status...</span>
                    </span>
                  ) : (
                    <span>Check Activation Status</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => forceLogoutAndRedirect("/login/patient")}
                  className="rounded-xl border border-[#1a1a1a] bg-transparent px-4 py-3 text-sm font-medium text-[#737373] transition-colors hover:border-[#2a2a2a] hover:text-[#a3a3a3]"
                >
                  Log out
                </button>
              </div>

              <div className="mt-7 border-t border-[#1a1a1a] pt-6">
                <p className="text-xs leading-relaxed text-[#404040]">
                  You will be notified via email once your account is fully activated. Until then, please wait or contact your care team directly if you have questions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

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
