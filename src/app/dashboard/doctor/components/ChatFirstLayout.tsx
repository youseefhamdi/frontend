"use client";

import { useState } from "react";
import { SearchIcon, SendIcon, PlusIcon, FileTextIcon, BoxIcon, SettingsIcon, LogOutIcon, UserIcon, ActivityIcon, BellIcon } from "./icons";

export default function ChatFirstLayout({
  children,
  patientList,
  selectedPatientId,
  onSelectPatient,
  doctorName,
  onLogout,
  contextPanel,
  composer,
}: {
  children: React.ReactNode;
  patientList: Array<{ id: string; fullName: string; status: string; threeDStatus: string; age?: number | null }>;
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  doctorName: string;
  onLogout: () => void;
  contextPanel: React.ReactNode;
  composer: React.ReactNode;
}) {
  const [patientSearch, setPatientSearch] = useState("");
  const [activeTool, setActiveTool] = useState<"files" | "3d" | "settings" | null>(null);

  const filtered = patientList.filter((p) => p.fullName.toLowerCase().includes(patientSearch.toLowerCase()));
  const selected = patientList.find((p) => p.id === selectedPatientId);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#020202] text-[#c8c8d0]">

      {/* ── PATIENT LIST (Left, 220px) ── */}
      <aside className="flex w-[220px] shrink-0 flex-col border-r border-white/[0.025] bg-[#030303]">
        <div className="flex items-center gap-2 border-b border-white/[0.025] px-3 py-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-white/[0.04] text-[11px] font-bold tracking-wider text-[#c8c8d0]">G</div>
          <span className="text-[12px] font-semibold tracking-wide text-[#c8c8d0]">gidaAI</span>
        </div>

        <div className="flex items-center gap-2 border-b border-white/[0.025] px-3 py-2">
          <SearchIcon size={13} className="text-[#484851]" />
          <input value={patientSearch} onChange={(e) => setPatientSearch(e.target.value)} placeholder="Find patient..." className="w-full bg-transparent text-[12px] text-[#c8c8d0] outline-none placeholder:text-[#484851]" />
        </div>

        <div className="flex-1 overflow-y-auto py-1">
          <div className="px-2 pb-1 pt-2">
            <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#484851]">Patients ({filtered.length})</span>
          </div>
          {filtered.map((p) => (
            <button key={p.id} onClick={() => onSelectPatient(p.id)}
              className={`group flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${selectedPatientId === p.id ? "bg-white/[0.03]" : "hover:bg-white/[0.015]"}`}>
              <div className={`h-2 w-2 shrink-0 rounded-full ${p.status === "active" ? "bg-[#3bb273]" : "bg-[#484851]"}`} />
              <div className="min-w-0 flex-1">
                <div className={`truncate text-[12px] ${selectedPatientId === p.id ? "font-medium text-[#c8c8d0]" : "text-[#70707a] group-hover:text-[#c8c8d0]"}`}>{p.fullName}</div>
                <div className="truncate text-[10px] text-[#484851]">{p.age ?? "?"} yrs · {p.threeDStatus.replace("_", " ")}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="border-t border-white/[0.025] p-2">
          <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[11px] text-[#484851] transition-colors hover:bg-white/[0.02] hover:text-[#70707a]">
            <PlusIcon size={13} /> New Patient
          </button>
          <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[11px] text-[#484851] transition-colors hover:bg-white/[0.02] hover:text-[#c44b5a]">
            <LogOutIcon size={13} /> Logout
          </button>
        </div>
      </aside>

      {/* ── CENTER: CHAT WORKSPACE ── */}
      <div className="flex flex-1 flex-col overflow-hidden bg-[#020202]">
        {/* Top Bar */}
        <header className="flex h-[48px] shrink-0 items-center justify-between border-b border-white/[0.025] bg-[#030303] px-5">
          <div className="flex items-center gap-4">
            {selected ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#484851]">Now chatting about</span>
                  <span className="text-[13px] font-semibold text-[#c8c8d0]">{selected.fullName}</span>
                  <span className={`h-1.5 w-1.5 rounded-full ${selected.status === "active" ? "bg-[#3bb273]" : "bg-[#c59b4e]"}`} />
                </div>
                <div className="h-4 w-px bg-white/[0.04]" />
                <div className="flex items-center gap-1.5 text-[10px] text-[#484851]">
                  <span>{selected.age ?? "?"}y</span>
                  <span>·</span>
                  <span>{selected.threeDStatus.replace("_", " ")}</span>
                </div>
              </>
            ) : (
              <span className="text-[13px] text-[#484851]">No patient selected</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3bb273] animate-[pulseLive_2s_ease-in-out_infinite]" />
              <span className="text-[#484851]">AI Online</span>
            </div>
            <div className="h-4 w-px bg-white/[0.04]" />
            <span className="text-[11px] text-[#484851]">{doctorName}</span>
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.04] text-[10px] font-bold text-[#70707a]">{doctorName.charAt(0)}</div>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>

        {/* Composer */}
        <div className="border-t border-white/[0.025] bg-[#030303] px-5 py-3">
          {composer}
        </div>
      </div>

      {/* ── RIGHT: PATIENT CONTEXT ── */}
      <aside className="flex w-[280px] shrink-0 flex-col border-l border-white/[0.025] bg-[#030303]">
        {contextPanel}
      </aside>
    </div>
  );
}
