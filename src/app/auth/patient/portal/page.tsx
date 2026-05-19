"use client";

import Link from "next/link";

export default function PatientPortalPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505]">
      {/* Ambient Background - Monochrome Silver Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 h-[900px] w-[900px] animate-[orbFloat1_35s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(163,163,163,0.09)_0%,rgba(163,163,163,0.02)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute -bottom-1/4 -right-1/4 h-[800px] w-[800px] animate-[orbFloat2_40s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(212,212,212,0.07)_0%,rgba(212,212,212,0.02)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute left-1/2 top-1/3 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-[radial-gradient(circle,rgba(250,250,250,0.05)_0%,transparent_60%)] blur-[130px]" />
      </div>

      {/* Film Grain Overlay */}
      <div className="pointer-events-none fixed inset-0 z-50 opacity-[0.025]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundSize: "200px",
      }} />

      {/* Content */}
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col px-6 py-12">
        {/* Back Link */}
        <Link href="/" className="group mb-12 inline-flex items-center gap-2 text-sm font-medium text-[#6b7280] transition-all duration-300 hover:text-[#e5e7eb]">
          <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1.5">←</span>
          <span>Back to Landing</span>
        </Link>

        {/* Header */}
        <div className="mb-16">
          <div className="mb-7 flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#262626] to-[#171717] ring-1 ring-white/[0.08] shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
              <svg className="h-6 w-6 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#737373]">gida AI Patient Portal</span>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-[#fafafa] md:text-5xl lg:text-6xl">
            Manage your journey
            <br />
            <span className="bg-gradient-to-r from-[#a3a3a3] to-[#e5e5e5] bg-clip-text text-transparent">with confidence</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#525252]">
            Access your medical records, surgical plans, and AI-powered health insights with secure, patient-centered care coordination.
          </p>
        </div>

        {/* Cards Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Login Card */}
          <article className="group relative rounded-[28px] border border-[#1f1f1f] bg-[#0a0a0a] p-px shadow-[0_40px_80px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.02)] transition-all duration-500 hover:border-[#2a2a2a] hover:shadow-[0_48px_96px_rgba(0,0,0,0.7)]">
            {/* Gradient border effect */}
            <div className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-white/[0.04] via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            
            <div className="relative rounded-[27px] bg-[#080808] p-9">
              {/* Icon */}
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#262626] to-[#1a1a1a] ring-1 ring-white/[0.06] shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                <svg className="h-7 w-7 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[#fafafa]">Patient Login</h2>
              <p className="mt-3.5 text-sm leading-relaxed text-[#525252]">
                Access your records, view surgical planning updates, and connect with your healthcare team securely.
              </p>

              <div className="mt-8 space-y-3">
                <Link
                  href="/login/patient"
                  className="group/btn flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#1a1a1a] to-[#333333] px-6 py-3.5 text-sm font-semibold text-[#fafafa] shadow-[0_8px_24px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:from-[#262626] hover:to-[#404040] hover:shadow-[0_12px_32px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] hover:scale-[1.015] active:scale-[0.985]"
                >
                  <span>Sign In</span>
                  <svg className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </Link>
                <Link
                  href="/auth/patient/login"
                  className="flex items-center justify-center text-xs text-[#404040] transition-colors hover:text-[#737373]"
                >
                  Alternative login page →
                </Link>
              </div>
            </div>
          </article>

          {/* Register Card */}
          <article className="group relative rounded-[28px] border border-[#1f1f1f] bg-[#0a0a0a] p-px shadow-[0_40px_80px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.02)] transition-all duration-500 hover:border-[#2a2a2a] hover:shadow-[0_48px_96px_rgba(0,0,0,0.7)]">
            {/* Gradient border effect */}
            <div className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-white/[0.04] via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            
            <div className="relative rounded-[27px] bg-[#080808] p-9">
              {/* Icon */}
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#262626] to-[#1a1a1a] ring-1 ring-white/[0.06] shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                <svg className="h-7 w-7 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0 0h3m-3 0h-3m-2.627-6.665a4.494 4.494 0 013.424 1.465M12 3.75v.665m0 0a4.494 4.494 0 00-3.424 1.465m6.253 5.172a6.743 6.743 0 01-3.75 3.75m-3.75-3.75a6.743 6.743 0 003.75 3.75m0 0v.665m0 0a4.494 4.494 0 01-3.424-1.465M12 20.25v-.665m0 0a4.494 4.494 0 003.424-1.465m-3.424 1.465a4.494 4.494 0 01-3.424-1.465m6.848 0a6.743 6.743 0 003.75-3.75m-3.75 3.75a6.743 6.743 0 01-3.75-3.75m0 0v-.665m0 0a4.494 4.494 0 013.424 1.465M12 3.75v.665m0 0a4.494 4.494 0 00-3.424 1.465m6.253 5.172a6.743 6.743 0 01-3.75 3.75" />
                </svg>
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[#fafafa]">Patient Register</h2>
              <p className="mt-3.5 text-sm leading-relaxed text-[#525252]">
                Create your account to begin secure onboarding, access AI-powered insights, and communicate with your care team.
              </p>

              <div className="mt-8 space-y-3">
                <Link
                  href="/auth/patient/register"
                  className="group/btn flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#262626] to-[#404040] px-6 py-3.5 text-sm font-semibold text-[#fafafa] shadow-[0_8px_24px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:from-[#333333] hover:to-[#4a4a4a] hover:shadow-[0_12px_32px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] hover:scale-[1.015] active:scale-[0.985]"
                >
                  <span>Create Account</span>
                  <svg className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </Link>
                <div className="flex items-center gap-2 text-xs text-[#404040]">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.971 11.971 0 0112 2.25c6.627 0 12 5.373 12 12s-5.373 12-12 12-12-5.373-12-12 5.373-12 12-12z" />
                  </svg>
                  <span>Secure & encrypted</span>
                </div>
              </div>
            </div>
          </article>
        </div>

        {/* Features Section */}
        <div className="mt-16 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-[#1a1a1a] bg-[#0a0a0a]/60 p-7 backdrop-blur-sm transition-all duration-300 hover:border-[#262626]">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#141414] ring-1 ring-white/[0.05]">
              <svg className="h-5 w-5 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l3.75-1.125M6 16.5v.75c0 1.24 1.01 2.25 2.25 2.25h7.5c1.24 0 2.25-1.01 2.25-2.25v-.75" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-[#d4d4d4]">Medical Records</h3>
            <p className="mt-2.5 text-sm text-[#525252]">Access your complete medical history, surgical plans, and AI-generated insights in one place.</p>
          </div>

          <div className="rounded-2xl border border-[#1a1a1a] bg-[#0a0a0a]/60 p-7 backdrop-blur-sm transition-all duration-300 hover:border-[#262626]">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#141414] ring-1 ring-white/[0.05]">
              <svg className="h-5 w-5 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-[#d4d4d4]">AI-Powered Insights</h3>
            <p className="mt-2.5 text-sm text-[#525252]">Receive personalized recommendations and surgical planning powered by advanced AI.</p>
          </div>

          <div className="rounded-2xl border border-[#1a1a1a] bg-[#0a0a0a]/60 p-7 backdrop-blur-sm transition-all duration-300 hover:border-[#262626]">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#141414] ring-1 ring-white/[0.05]">
              <svg className="h-5 w-5 text-[#a3a3a3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-[#d4d4d4]">Secure & Private</h3>
            <p className="mt-2.5 text-sm text-[#525252]">End-to-end encryption ensures your medical data remains confidential and protected.</p>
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
