"use client";

import { useState } from "react";
import { HomeIcon, UsersIcon, MessageSquareIcon, BoxIcon, ActivityIcon, CommandIcon, SearchIcon, BellIcon, PlusIcon } from "./icons";
import CommandPalette from "./CommandPalette";

export type NavKey = "overview" | "patients" | "chat" | "3d" | "status";

const NAV: { key: NavKey; label: string; icon: typeof HomeIcon; count?: number }[] = [
  { key: "overview", label: "Overview", icon: HomeIcon },
  { key: "patients", label: "Patients", icon: UsersIcon },
  { key: "chat", label: "AI Chat", icon: MessageSquareIcon },
  { key: "3d", label: "3D Tasks", icon: BoxIcon },
  { key: "status", label: "Status", icon: ActivityIcon },
];

export default function AppShell({
  children,
  activeNav,
  onNavChange,
  patientList,
  selectedPatientId,
  onSelectPatient,
  doctorName,
  onLogout,
  inspectorContent,
}: {
  children: React.ReactNode;
  activeNav: NavKey;
  onNavChange: (k: NavKey) => void;
  patientList: Array<{ id: string; fullName: string; status: string; threeDStatus: string }>;
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  doctorName: string;
  onLogout: () => void;
  inspectorContent: React.ReactNode;
}) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState("");

  const filteredPatients = patientList.filter((p) => p.fullName.toLowerCase().includes(sidebarSearch.toLowerCase()));

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#06060a] text-[#ececf1]">
      {/* ── LEFT NAV BAR (56px) ── */}
      <nav className="flex w-[56px] shrink-0 flex-col items-center border-r border-white/[0.04] bg-[#08080c] py-3">
        <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#5b8def] to-[#8b7fd9]">
          <span className="text-[11px] font-bold text-white">G</span>
        </div>

        <div className="flex flex-1 flex-col gap-0.5">
          {NAV.map((n) => {
            const Icon = n.icon;
            const isActive = activeNav === n.key;
            return (
              <button key={n.key} onClick={() => onNavChange(n.key)} title={n.label}
                className={`group relative flex h-10 w-10 items-center justify-center rounded-lg transition-all ${isActive ? "bg-[#5b8def]/10 text-[#5b8def]" : "text-[#5e5e72] hover:bg-white/[0.03] hover:text-[#8e8ea0]"}`}>
                {isActive && <div className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r bg-[#5b8def]" />}
                <Icon size={18} />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-0.5">
          <button onClick={() => setPaletteOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-lg text-[#5e5e72] transition-colors hover:bg-white/[0.03] hover:text-[#8e8ea0]"><CommandIcon size={18} /></button>
          <button onClick={onLogout} className="flex h-10 w-10 items-center justify-center rounded-lg text-[#5e5e72] transition-colors hover:bg-white/[0.03] hover:text-[#e74c5c]"><span className="text-[10px] font-bold">⌘Q</span></button>
        </div>
      </nav>

      {/* ── PATIENT LIST PANEL (240px) ── */}
      <aside className="flex w-[240px] shrink-0 flex-col border-r border-white/[0.04] bg-[#08080c]">
        <div className="flex items-center gap-2 border-b border-white/[0.04] px-3 py-2.5">
          <SearchIcon size={14} className="text-[#5e5e72] shrink-0" />
          <input value={sidebarSearch} onChange={(e) => setSidebarSearch(e.target.value)} placeholder="Find patient..." className="w-full bg-transparent text-[12px] text-[#ececf1] outline-none placeholder:text-[#5e5e72]" />
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="px-2 py-2">
            <div className="text-label mb-1.5 px-2">Recent Patients ({filteredPatients.length})</div>
            <div className="space-y-0.5">
              {filteredPatients.map((p) => (
                <button key={p.id} onClick={() => onSelectPatient(p.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] transition-all ${selectedPatientId === p.id ? "bg-[#5b8def]/8 text-[#ececf1] ring-1 ring-[#5b8def]/20" : "text-[#8e8ea0] hover:bg-white/[0.02] hover:text-[#ececf1]"}`}>
                  <div className={`status-dot shrink-0 ${p.status === "active" ? "online" : "busy"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{p.fullName}</div>
                    <div className="truncate text-[10px] text-[#5e5e72]">{p.threeDStatus.replace("_", " ")}</div>
                  </div>
                  {selectedPatientId === p.id && <div className="h-1.5 w-1.5 rounded-full bg-[#5b8def]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
        <button onClick={() => window.location.href = "/dashboard/doctor/patient/new"} className="mx-2 mb-2 flex items-center justify-center gap-2 rounded-lg border border-dashed border-white/[0.06] py-2 text-[11px] text-[#5e5e72] transition-colors hover:border-[#5b8def]/30 hover:text-[#5b8def]">
          <PlusIcon size={14} /> Add Patient
        </button>
      </aside>

      {/* ── MAIN CONTENT AREA ── */}
      <main className="flex flex-1 flex-col overflow-hidden bg-[#06060a]">
        {/* Top Bar */}
        <header className="flex h-[44px] shrink-0 items-center justify-between border-b border-white/[0.04] px-4">
          <div className="flex items-center gap-1">
            {NAV.map((n) => (
              <button key={n.key} onClick={() => onNavChange(n.key)} className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors ${activeNav === n.key ? "bg-white/[0.06] text-[#ececf1]" : "text-[#5e5e72] hover:text-[#8e8ea0]"}`}>
                {n.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setPaletteOpen(true)} className="flex items-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-1 text-[11px] text-[#5e5e72] transition-colors hover:border-white/[0.1]">
              <SearchIcon size={12} /> ⌘K
            </button>
            <div className="h-4 w-px bg-white/[0.06]" />
            <button className="relative text-[#5e5e72] hover:text-[#ececf1]"><BellIcon size={16} /><span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#e74c5c]" /></button>
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#5b8def]/20 to-[#8b7fd9]/20 text-[11px] font-bold text-[#5b8def] ring-1 ring-white/[0.06]">{doctorName?.charAt(0) || "D"}</div>
          </div>
        </header>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto">{children}</div>

          {/* Inspector Panel */}
          <aside className="w-[300px] shrink-0 overflow-y-auto border-l border-white/[0.04] bg-[#0a0a12] animate-panelSlideIn">
            {inspectorContent}
          </aside>
        </div>

        {/* Status Bar */}
        <footer className="flex h-[24px] shrink-0 items-center justify-between border-t border-white/[0.04] bg-[#08080c] px-3 text-[10px] text-[#5e5e72]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="status-dot online" /> System Online</span>
            <span>Conn: 12ms</span>
            <span>v2.4.0</span>
          </div>
          <div className="flex items-center gap-3">
            <span>{patientList.length} patients indexed</span>
            <span>Django OK</span>
            <span>Orchestrator OK</span>
          </div>
        </footer>
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onSelect={(id) => {
        if (id === "overview" || id === "patients" || id === "chat" || id === "3d" || id === "status") onNavChange(id as NavKey);
        if (id === "logout") onLogout();
      }} />
    </div>
  );
}
