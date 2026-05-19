"use client";

import { useState } from "react";
import type { MenuKey } from "./types";
import { HomeIcon, UsersIcon, MessageSquareIcon, BoxIcon, ActivityIcon, PlusCircleIcon, LogOutIcon, SparklesIcon } from "./icons";

const navItems: { key: MenuKey; label: string; icon: typeof HomeIcon }[] = [
  { key: "overview", label: "Overview", icon: HomeIcon },
  { key: "patients", label: "Patients", icon: UsersIcon },
  { key: "chat", label: "AI Chat", icon: MessageSquareIcon },
  { key: "three-d-tasks", label: "3D Tasks", icon: BoxIcon },
  { key: "status", label: "Status Feed", icon: ActivityIcon },
];

export default function PremiumSidebar({
  active,
  onChange,
  doctorName,
  onLogout,
}: {
  active: MenuKey;
  onChange: (k: MenuKey) => void;
  doctorName: string;
  onLogout: () => void;
}) {
  const [hoverTooltip, setHoverTooltip] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });

  return (
    <aside className="relative flex h-screen w-[72px] shrink-0 flex-col items-center border-r border-white/[0.04] bg-gradient-to-b from-[#08080c] via-[#0a0a10] to-[#06060a] py-5 z-30">
      {/* Animated top accent line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#c9b896] to-transparent opacity-30" />

      {/* Logo */}
      <div className="mb-8 flex flex-col items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#c9b896] to-[#8a7a62] shadow-[0_0_20px_rgba(201,184,150,0.25)]">
          <SparklesIcon size={18} className="text-[#0a0a0a]" />
        </div>
        <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#c9b896]">GIDA</span>
      </div>

      {/* Nav Items */}
      <nav className="flex flex-1 flex-col items-center gap-2">
        {navItems.map((item) => {
          const isActive = active === item.key;
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              onClick={() => onChange(item.key)}
              onMouseMove={(e) => { setHoverTooltip(item.label); setHoverPos({ x: e.clientX + 18, y: e.clientY }); }}
              onMouseLeave={() => setHoverTooltip(null)}
              className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-300 ${
                isActive
                  ? "bg-gradient-to-br from-[#c9b896]/20 to-[#8a7a62]/10 text-[#eaddcf] shadow-[0_0_16px_rgba(201,184,150,0.15),inset_0_1px_1px_rgba(255,255,255,0.05)]"
                  : "text-[#5c5755] hover:bg-white/[0.04] hover:text-[#9c9590]"
              }`}
            >
              {isActive && (
                <span className="absolute -left-[1px] top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#c9b896] to-[#8a7a62] shadow-[0_0_8px_rgba(201,184,150,0.4)]" />
              )}
              <Icon size={20} className={isActive ? "drop-shadow-[0_0_6px_rgba(201,184,150,0.5)]" : ""} />
              {isActive && (
                <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-[#c9b896]/10" />
              )}
            </button>
          );
        })}

        {/* Divider */}
        <div className="my-2 h-px w-6 bg-white/[0.05]" />

        {/* Add Patient action */}
        <button
          onClick={() => onChange("add-patient")}
          className="group flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#c9b896] to-[#b0966e] text-[#0a0a0a] shadow-[0_0_20px_rgba(201,184,150,0.25)] transition-all duration-300 hover:shadow-[0_0_28px_rgba(201,184,150,0.4)] hover:scale-105 active:scale-95"
        >
          <PlusCircleIcon size={20} />
        </button>
      </nav>

      {/* Bottom: Profile */}
      <div className="flex flex-col items-center gap-3">
        <div className="group relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1a1a2a] to-[#0f0f18] ring-1 ring-white/[0.06] transition-all hover:ring-[#c9b896]/20">
          <span className="text-[11px] font-bold text-[#c9b896]">{doctorName?.charAt(0)?.toUpperCase() || "D"}</span>
        </div>
        <button
          onClick={onLogout}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5c5755] transition-colors hover:bg-white/[0.04] hover:text-rose-400"
          title="Logout"
        >
          <LogOutIcon size={17} />
        </button>
      </div>

      {/* Tooltip */}
      {hoverTooltip && (
        <div
          className="pointer-events-none fixed z-[100] rounded-lg border border-white/[0.08] bg-[#0f0f17]/95 px-3 py-1.5 text-[11px] font-medium text-[#e8e4df] shadow-2xl backdrop-blur-xl"
          style={{ left: hoverPos.x, top: hoverPos.y }}
        >
          {hoverTooltip}
        </div>
      )}
    </aside>
  );
}
