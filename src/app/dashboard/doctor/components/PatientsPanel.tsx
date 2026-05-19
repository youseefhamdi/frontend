"use client";

import { useState, useMemo } from "react";
import type { PatientRecord } from "./types";
import { completenessScore } from "./utils";

type FilterKey = "all" | "active" | "archived" | "3d-pending" | "3d-done" | "incomplete";
type SortKey = "name" | "date" | "completeness" | "age";

export default function PatientsPanel({
  patients,
  onSelectPatient,
  onArchiveToggle,
}: {
  patients: PatientRecord[];
  onSelectPatient: (id: string) => void;
  onArchiveToggle: (id: string, status: "active" | "passive") => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("date");
  const [batchMode, setBatchMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const counts = useMemo(() => ({
    all: patients.length,
    active: patients.filter((p) => p.status === "active").length,
    archived: patients.filter((p) => p.status === "passive").length,
    "3d-pending": patients.filter((p) => p.threeDStatus === "not_started" && (p.radiologyFileUrl || p.clinical?.radiologySummary)).length,
    "3d-done": patients.filter((p) => p.threeDStatus === "finished").length,
    incomplete: patients.filter((p) => completenessScore(p) < 60).length,
  }), [patients]);

  const filtered = useMemo(() => {
    let list = [...patients];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((p) => p.fullName.toLowerCase().includes(q) || p.id.toLowerCase().includes(q));
    }
    switch (filter) {
      case "active": list = list.filter((p) => p.status === "active"); break;
      case "archived": list = list.filter((p) => p.status === "passive"); break;
      case "3d-pending": list = list.filter((p) => p.threeDStatus === "not_started" && (p.radiologyFileUrl || p.clinical?.radiologySummary)); break;
      case "3d-done": list = list.filter((p) => p.threeDStatus === "finished"); break;
      case "incomplete": list = list.filter((p) => completenessScore(p) < 60); break;
    }
    switch (sort) {
      case "name": list.sort((a, b) => a.fullName.localeCompare(b.fullName)); break;
      case "date": list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)); break;
      case "completeness": list.sort((a, b) => completenessScore(b) - completenessScore(a)); break;
      case "age": list.sort((a, b) => (b.age || 0) - (a.age || 0)); break;
    }
    return list;
  }, [patients, query, filter, sort]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const batchAction = (status: "active" | "passive") => {
    selected.forEach((id) => onArchiveToggle(id, status));
    setSelected(new Set());
  };

  const filters: { key: FilterKey; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "archived", label: "Archived" },
    { key: "3d-pending", label: "3D Pending" },
    { key: "3d-done", label: "3D Done" },
    { key: "incomplete", label: "Incomplete" },
  ];

  return (
    <div className="px-8 pt-6 pb-8 max-w-[1200px] mx-auto">
      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#6b6975"
            strokeWidth={2}
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patients by name or ID..."
            className="w-full py-2.5 pl-9 pr-3 rounded-2xl text-sm outline-none
              bg-[#14131a] border border-white/[0.04] text-[#e8e6e1]
              placeholder:text-[#6b6975]
              focus:border-[#c8a96e]/25 focus:ring-1 focus:ring-[#c8a96e]/10
              transition-colors duration-200"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="py-2.5 px-3.5 rounded-2xl text-xs bg-[#14131a] border border-white/[0.04]
            text-[#9c9aa6] outline-none cursor-pointer focus:border-[#c8a96e]/25 transition-colors duration-200"
        >
          <option value="date">Sort: Date</option>
          <option value="name">Sort: Name</option>
          <option value="completeness">Sort: Completeness</option>
          <option value="age">Sort: Age</option>
        </select>
        <button
          onClick={() => { setBatchMode((v) => !v); setSelected(new Set()); }}
          className={`py-2.5 px-3.5 rounded-2xl text-xs cursor-pointer transition-colors duration-200 border
            ${batchMode
              ? "bg-[#c8a96e]/10 border-[#c8a96e]/20 text-[#c8a96e]"
              : "bg-[#14131a] border-white/[0.04] text-[#9c9aa6] hover:bg-white/[0.035]"
            }`}
        >
          {batchMode ? "Done" : "Batch"}
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-all duration-200 border
              ${filter === f.key
                ? "bg-[#c8a96e]/10 border-[#c8a96e]/20 text-[#c8a96e]"
                : "bg-transparent border-white/[0.04] text-[#6b6975] hover:bg-white/[0.035] hover:text-[#9c9aa6]"
              }`}
          >
            {f.label}
            <span className="opacity-50 ml-1">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      {/* Batch Actions */}
      {batchMode && selected.size > 0 && (
        <div className="flex items-center gap-2.5 mb-4 px-3.5 py-2.5 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
          <span className="text-xs text-[#9c9aa6]">{selected.size} selected</span>
          <button
            onClick={() => batchAction("active")}
            className="px-3 py-1.5 rounded-xl text-[11px] cursor-pointer transition-all duration-200
              bg-[#3dd598]/10 border border-[#3dd598]/20 text-[#3dd598] hover:bg-[#3dd598]/15"
          >
            Activate
          </button>
          <button
            onClick={() => batchAction("passive")}
            className="px-3 py-1.5 rounded-xl text-[11px] cursor-pointer transition-all duration-200
              bg-[#e8c46a]/10 border border-[#e8c46a]/20 text-[#e8c46a] hover:bg-[#e8c46a]/15"
          >
            Archive
          </button>
          <button
            onClick={() => setSelected(new Set())}
            className="ml-auto text-[11px] text-[#6b6975] bg-transparent border-none cursor-pointer hover:text-[#9c9aa6] transition-colors duration-200"
          >
            Clear
          </button>
        </div>
      )}

      {/* Patient List — Premium Executive */}
      <div className="flex flex-col gap-2">
        {filtered.map((p) => {
          const score = completenessScore(p);
          const isSelected = selected.has(p.id);
          const scoreColor = score >= 80 ? "#3dd598" : score >= 50 ? "#e8c46a" : "#d4a5a0";
          return (
            <div
              key={p.id}
              onClick={() => !batchMode && onSelectPatient(p.id)}
              className={`group relative flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 cursor-pointer
                ${isSelected
                  ? "bg-[#c8a96e]/[0.04] border border-[#c8a96e]/15 shadow-[0_0_24px_rgba(200,169,110,0.05)]"
                  : "bg-[#14131a]/60 border border-white/[0.03]"
                }
                hover:bg-white/[0.025] hover:border-white/[0.06] hover:shadow-[0_4px_24px_rgba(0,0,0,0.3)]
                hover:-translate-y-px
              `}
            >
              {/* Checkbox */}
              {batchMode && (
                <button
                  onClick={(e) => { e.stopPropagation(); toggleSelect(p.id); }}
                  className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 cursor-pointer transition-all duration-200 border
                    ${isSelected
                      ? "bg-[#c8a96e] border-[#c8a96e]"
                      : "bg-transparent border-white/[0.08] hover:border-[#c8a96e]/30"
                    }`}
                >
                  {isSelected && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth={3}>
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              )}

              {/* Avatar */}
              <div className="w-11 h-11 rounded-xl flex items-center justify-center text-[15px] font-bold flex-shrink-0
                bg-gradient-to-br from-[#c8a96e]/15 to-[#c8a96e]/5 text-[#c8a96e]
                ring-1 ring-[#c8a96e]/20 border border-[#c8a96e]/8">
                {p.fullName.charAt(0)}
              </div>

              {/* Primary Info */}
              <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-semibold text-[#e8e6e1] truncate">{p.fullName}</span>
                  <span className="flex-shrink-0 text-[9px] text-[#6b6975] font-mono">{p.id.slice(0, 12)}...</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#6b6975]">
                  <span>{p.age ?? "?"}y</span>
                  <span className="w-px h-3 bg-white/[0.06]" />
                  <span>{p.gender || "?"}</span>
                  <span className="w-px h-3 bg-white/[0.06]" />
                  <span>Blood: {p.bloodType || "?"}</span>
                </div>
              </div>

              {/* Completeness */}
              <div className="hidden sm:flex flex-col w-28 gap-1.5">
                <div className="flex justify-between">
                  <span className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#6b6975]">Completeness</span>
                  <span className="text-[10px] font-bold" style={{ color: scoreColor }}>{Math.round(score)}%</span>
                </div>
                <div className="h-[3px] rounded-full bg-white/[0.04] overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700 ease-out" style={{ width: `${score}%`, backgroundColor: scoreColor }} />
                </div>
              </div>

              {/* File Indicators */}
              <div className="hidden md:flex items-center gap-1.5">
                <FileIcon present={!!(p.reportsFileUrl || p.clinical?.reportsSummary)} label="R" />
                <FileIcon present={!!(p.radiologyFileUrl || p.clinical?.radiologySummary)} label="Img" />
                <FileIcon present={!!(p.protocolFileUrl || p.clinical?.protocolSummary)} label="P" />
                <FileIcon present={!!(p.geneticsFileUrl || p.clinical?.geneticsSummary)} label="G" />
              </div>

              {/* Status */}
              <span
                className={`flex-shrink-0 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-[0.06em] border
                  ${p.status === "active"
                    ? "bg-[#3dd598]/10 text-[#3dd598] border-[#3dd598]/20"
                    : "bg-[#6b6975]/10 text-[#6b6975] border-[#6b6975]/20"
                  }`}
              >
                {p.status}
              </span>

              {/* Arrow on hover */}
              <svg
                className="w-4 h-4 text-[#6b6975] opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex-shrink-0"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>

              {/* Actions overlay on hover */}
              {!batchMode && (
                <div className="absolute right-12 top-1/2 -translate-y-1/2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none group-hover:pointer-events-auto">
                  <button
                    onClick={(e) => { e.stopPropagation(); onArchiveToggle(p.id, p.status === "active" ? "passive" : "active"); }}
                    className="px-3 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-all duration-200
                      bg-white/[0.04] border border-white/[0.06] text-[#9c9aa6]
                      hover:bg-white/[0.08] hover:text-[#e8e6e1]"
                  >
                    {p.status === "active" ? "Archive" : "Activate"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-[#6b6975] text-sm">
          No patients match your filters.
        </div>
      )}
    </div>
  );
}

function FileIcon({ present, label }: { present: boolean; label: string }) {
  return (
    <span
      className={`w-6 h-6 flex items-center justify-center rounded-md text-[9px] font-bold border transition-all duration-200
        ${present
          ? "bg-[#3dd598]/10 text-[#3dd598] border-[#3dd598]/20 shadow-[0_0_6px_rgba(61,213,152,0.08)]"
          : "bg-white/[0.02] text-[#6b6975] border-white/[0.04]"
        }`}
    >
      {label}
    </span>
  );
}
