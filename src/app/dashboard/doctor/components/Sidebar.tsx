"use client";

import Image from "next/image";
import type { MenuKey, PatientRecord } from "./types";
import {
  ChatIcon,
  CubeIcon,
  AddUserIcon,
  ArchiveIcon,
  DashboardIcon,
  EditIcon,
  SettingsIcon,
  MenuIcon,
} from "./icons";

const menuGroups: {
  title: string;
  items: { key: MenuKey; label: string; icon: React.ReactNode; badge?: string }[];
}[] = [
  {
    title: "Console",
    items: [
      { key: "contextual-ai-chat", label: "Clinical Assistant", icon: <ChatIcon size={15} />, badge: "Primary" },
      { key: "three-d-tasks", label: "3D Tasks", icon: <CubeIcon size={15} /> },
    ],
  },
  {
    title: "Patient Cases",
    items: [
      { key: "add-patient", label: "Add Patient", icon: <AddUserIcon size={15} /> },
      { key: "patient-archive", label: "Patient Archive", icon: <ArchiveIcon size={15} /> },
    ],
  },
  {
    title: "Overview",
    items: [
      { key: "dashboard", label: "Dashboard", icon: <DashboardIcon size={15} /> },
      { key: "status-updates", label: "Status Updates", icon: <EditIcon size={15} /> },
    ],
  },
];

export default function Sidebar({
  name,
  activeMenu,
  setActiveMenu,
  patients,
  patientsFor3dQueue,
  active,
  sidebarOpen,
  setSidebarOpen,
}: {
  name: string;
  activeMenu: MenuKey;
  setActiveMenu: (k: MenuKey) => void;
  patients: PatientRecord[];
  patientsFor3dQueue: PatientRecord[];
  active: number;
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const total = patients.length;

  return (
    <>
      {/* Mobile overlay with premium backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/70 backdrop-blur-xl transition-opacity duration-300 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed left-0 top-0 z-30 flex h-full w-[280px] flex-col border-r border-white/[0.04] bg-gradient-to-b from-[#080808]/95 to-[#040404]/95 backdrop-blur-2xl transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] md:relative md:top-auto md:h-[calc(100dvh-60px)] md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top gold accent line */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#c4a882]/30 to-transparent" />

        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center">
            <Image src="/icon.svg" alt="GidaAI" width={36} height={36} className="h-9 w-9 object-contain drop-shadow-[0_0_10px_rgba(196,168,130,0.35)]" priority />
          </div>
          <div className="flex flex-col">
            <span className="text-[15px] font-semibold tracking-tight text-[#e8e4df]">GidaAI</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-600">Doctor Console</span>
          </div>
        </div>

        {/* Scrollable nav */}
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {menuGroups.map((group) => (
            <div key={group.title} className="mb-1">
              <span className="mb-1 block px-2 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-600">
                {group.title}
              </span>
              <div className="flex flex-col gap-[3px]">
                {group.items.map((item) => {
                  let badgeCount: number | undefined;
                  if (item.key === "patient-archive") badgeCount = total;
                  if (item.key === "three-d-tasks") badgeCount = patientsFor3dQueue.length;
                  if (item.key === "contextual-ai-chat") badgeCount = active > 0 ? active : undefined;
                  const isActive = activeMenu === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => { setActiveMenu(item.key); setSidebarOpen(false); }}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-[10px] text-left text-[13px] font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                        isActive
                          ? "bg-gradient-to-br from-[#c4a882]/12 to-[#c4a882]/4 text-[#e8e4df] shadow-[inset_0_0_0_1px_rgba(196,168,130,0.12),0_4px_16px_rgba(0,0,0,0.2)]"
                          : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200"
                      }`}
                    >
                      {/* Active left bar */}
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-[#c4a882] shadow-[0_0_8px_rgba(196,168,130,0.5)]" />
                      )}
                      <span className={`flex items-center transition-colors duration-300 ${isActive ? "text-[#c4a882]" : "text-zinc-500 group-hover:text-zinc-300"}`}>
                        {item.icon}
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {badgeCount !== undefined && badgeCount > 0 ? (
                        <span className="shrink-0 rounded-full bg-[#c4a882] px-[8px] py-[2px] text-[10px] font-bold text-black shadow-[0_2px_8px_rgba(196,168,130,0.3)]">
                          {badgeCount}
                        </span>
                      ) : item.badge ? (
                        <span className="shrink-0 rounded-full border border-[#c4a882]/35 bg-[#c4a882]/8 px-[6px] py-[2px] text-[8px] font-bold uppercase tracking-[0.1em] text-[#c4a882]">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Divider with gradient */}
          <div className="my-3 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />

          {/* Mini Stats — Premium Bento-style */}
          <div className="flex gap-2 py-1">
            <div className="group flex flex-1 flex-col items-center gap-1.5 rounded-xl border border-white/[0.04] bg-white/[0.01] py-3 transition-all duration-300 hover:border-emerald-400/20 hover:bg-emerald-400/[0.03]">
              <span className="text-[15px] font-bold tabular-nums text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.25)]">{active}</span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-zinc-600 group-hover:text-emerald-400/70 transition-colors">Active</span>
            </div>
            <div className="group flex flex-1 flex-col items-center gap-1.5 rounded-xl border border-white/[0.04] bg-white/[0.01] py-3 transition-all duration-300 hover:border-zinc-400/20 hover:bg-zinc-400/[0.03]">
              <span className="text-[15px] font-bold tabular-nums text-zinc-400">{patients.filter(p => p.status === "passive").length}</span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-zinc-600 group-hover:text-zinc-400/70 transition-colors">Archived</span>
            </div>
            <div className="group flex flex-1 flex-col items-center gap-1.5 rounded-xl border border-white/[0.04] bg-white/[0.01] py-3 transition-all duration-300 hover:border-sky-400/20 hover:bg-sky-400/[0.03]">
              <span className="text-[15px] font-bold tabular-nums text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.25)]">{patientsFor3dQueue.length}</span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-zinc-600 group-hover:text-sky-400/70 transition-colors">3D</span>
            </div>
          </div>
        </div>

        {/* Profile Card — Premium */}
        <div className="mx-3 mb-3 shrink-0">
          <div className="relative overflow-hidden rounded-[16px] border border-white/[0.05] bg-gradient-to-b from-[#0c0c0c] to-[#060606] p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]">
            {/* Subtle gold glow */}
            <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-[#c4a882]/[0.06] blur-[30px]" />
            <div className="relative flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c4a882]/20 bg-gradient-to-br from-[#c4a882]/20 to-[#c4a882]/5 text-[13px] font-bold text-[#c4a882] shadow-[0_0_12px_rgba(196,168,130,0.1)]">
                {name.charAt(0).toUpperCase()}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-xs font-semibold text-[#e8e4df]">Dr. {name}</span>
                <span className="text-[10px] text-zinc-600">Surgical Assistant</span>
              </div>
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 transition-all duration-200 hover:bg-white/[0.04] hover:text-zinc-300"
                title="Settings"
                onClick={() => alert("Settings panel \u2014 coming soon")}
              >
                <SettingsIcon size={14} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile toggle floating button — Premium Glass Pill */}
      <button
        type="button"
        onClick={() => setSidebarOpen((s) => !s)}
        className="fixed left-4 top-4 z-40 flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-black/70 text-zinc-300 shadow-lg backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-black/90 md:hidden"
        aria-label="Toggle sidebar"
      >
        <MenuIcon size={18} />
      </button>
    </>
  );
}
