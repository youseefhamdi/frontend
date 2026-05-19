"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { PatientRecord } from "./types";
import { RefreshIcon, DownloadIcon, SearchIcon, XIcon, ExternalLinkIcon, ArrowRightIcon, CheckIcon, FileTextIcon, DnaIcon, ClipboardIcon, CalendarIcon, CircleDotIcon } from "./icons";
import { completenessScore, isIncomplete, formatDisplayDate } from "./utils";

export default function PatientArchivePanel({
  patients,
  filteredArchive,
  archiveQuery,
  setArchiveQuery,
  archiveFilter,
  setArchiveFilter,
  archiveSort,
  setArchiveSort,
  archive3dFilter,
  setArchive3dFilter,
  showIncompleteOnly,
  setShowIncompleteOnly,
  archiveSelected,
  setArchiveSelected,
  showArchiveConfirm,
  setShowArchiveConfirm,
  archiveConfirmPatient,
  setArchiveConfirmPatient,
  archiveConfirmAction,
  setArchiveConfirmAction,
  detailDrawerPatient,
  setDetailDrawerPatient,
  archiveBatchAction,
  setArchiveBatchAction,
  isBatchProcessing,
  batchToggleStatus,
  refreshPatients,
  togglePatientStatus,
  setActiveMenu,
  setSelectedPatientId,
}: {
  patients: PatientRecord[];
  filteredArchive: PatientRecord[];
  archiveQuery: string;
  setArchiveQuery: (s: string) => void;
  archiveFilter: "all" | "active" | "passive";
  setArchiveFilter: (f: "all" | "active" | "passive") => void;
  archiveSort: "name" | "date" | "status";
  setArchiveSort: (s: "name" | "date" | "status") => void;
  archive3dFilter: "all" | "queue" | "progress" | "done";
  setArchive3dFilter: (f: "all" | "queue" | "progress" | "done") => void;
  showIncompleteOnly: boolean;
  setShowIncompleteOnly: (v: boolean) => void;
  archiveSelected: Set<string>;
  setArchiveSelected: React.Dispatch<React.SetStateAction<Set<string>>>;
  showArchiveConfirm: boolean;
  setShowArchiveConfirm: (v: boolean) => void;
  archiveConfirmPatient: PatientRecord | null;
  setArchiveConfirmPatient: (p: PatientRecord | null) => void;
  archiveConfirmAction: "archive" | "activate";
  setArchiveConfirmAction: (a: "archive" | "activate") => void;
  detailDrawerPatient: PatientRecord | null;
  setDetailDrawerPatient: (p: PatientRecord | null) => void;
  archiveBatchAction: "archive" | "activate" | null;
  setArchiveBatchAction: (a: "archive" | "activate" | null) => void;
  isBatchProcessing: boolean;
  batchToggleStatus: (ids: string[], status: "active" | "passive") => Promise<void>;
  refreshPatients: () => Promise<void>;
  togglePatientStatus: (id: string, status: "active" | "passive") => Promise<void>;
  setActiveMenu: (k: "contextual-ai-chat" | "three-d-tasks") => void;
  setSelectedPatientId: (id: string) => void;
}) {
  const router = useRouter();

  const comparePatients = useMemo(() => {
    const sel = Array.from(archiveSelected).slice(0, 2);
    return [patients.find((p) => p.id === sel[0]) || null, patients.find((p) => p.id === sel[1]) || null] as [PatientRecord | null, PatientRecord | null];
  }, [archiveSelected, patients]);
  const showComparePanel = archiveSelected.size >= 1 && archiveSelected.size <= 2 && comparePatients[0] !== null;

  const [detailTab, setDetailTab] = useState<"overview" | "files" | "timeline">("overview");

  function toggleSelection(id: string) {
    setArchiveSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllVisible() {
    setArchiveSelected(new Set(filteredArchive.map((p) => p.id)));
  }

  function deselectAll() {
    setArchiveSelected(new Set());
  }

  function openArchiveConfirm(p: PatientRecord, action: "archive" | "activate") {
    setArchiveConfirmPatient(p);
    setArchiveConfirmAction(action);
    setShowArchiveConfirm(true);
  }

  function exportPatientsToCSV(items: PatientRecord[]) {
    const headers = ["Name", "ID", "Age", "Gender", "Blood", "Status", "WhatsApp", "Email", "Created", "3D Status"];
    const rows = items.map((p) => [
      p.fullName, p.id, String(p.age ?? ""), p.gender, p.bloodType, p.status,
      p.contactWhatsApp, p.contactEmail, p.createdAt, p.threeDStatus,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `gida_patients_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const threeDBadgeLabel = (p: PatientRecord) => {
    const hasRadiology = Boolean(p.radiologyFileUrl || (p.clinical?.radiologySummary || "").trim());
    if (p.threeDStatus === "finished") return { text: "3D Ready", color: "emerald" };
    if (p.threeDStatus === "in_progress") return { text: "Processing", color: "amber" };
    if (hasRadiology) return { text: "3D Queue", color: "sky" };
    return null;
  };

  const badgeColor = (color: string) => {
    const map: Record<string, string> = {
      emerald: "text-emerald-400 border-emerald-400/15 bg-emerald-400/[0.07]",
      amber: "text-amber-400 border-amber-400/15 bg-amber-400/[0.07]",
      sky: "text-sky-400 border-sky-400/15 bg-sky-400/[0.07]",
    };
    return map[color] || map.emerald;
  };

  /* ── Render ── */
  return (
    <div className="h-full overflow-y-auto">
      <div className="space-y-5 p-5 md:p-6">

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight text-[#e8e4df]">Patient Archive</h2>
            <p className="mt-0.5 text-[13px] text-zinc-600">
              {filteredArchive.length} case{filteredArchive.length !== 1 ? "s" : ""} found
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void refreshPatients()} className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-[7px] text-[11px] font-medium text-zinc-400 transition-all duration-200 hover:bg-white/[0.05] hover:text-zinc-200">
              <RefreshIcon size={13} /> Refresh
            </button>
            <button type="button" onClick={() => exportPatientsToCSV(filteredArchive)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-[7px] text-[11px] font-medium text-zinc-400 transition-all duration-200 hover:bg-white/[0.05] hover:text-zinc-200">
              <DownloadIcon size={13} /> Export
            </button>
          </div>
        </div>

        {/* Filter Bar — Premium Glass */}
        <div className="rounded-[16px] border border-white/[0.04] bg-gradient-to-b from-[#0c0c0c] to-[#060606] p-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.03)]">
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Status tabs */}
            <div className="flex gap-1 rounded-xl border border-white/[0.05] bg-white/[0.01] p-[3px]">
              {(["all", "active", "passive"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setArchiveFilter(f)}
                  className={`relative rounded-[10px] px-3.5 py-[7px] text-[11px] font-semibold transition-all duration-300 ${
                    archiveFilter === f
                      ? "bg-white/[0.06] text-[#e8e4df] shadow-[0_2px_8px_rgba(0,0,0,0.3)]"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {f === "all" ? "All" : f === "active" ? "Active" : "Archived"}
                  <span className={`ml-1.5 rounded-full px-[6px] py-[1px] text-[9px] font-bold ${archiveFilter === f ? "bg-white/[0.08] text-zinc-300" : "text-zinc-700"}`}>
                    {f === "all" ? patients.length : patients.filter((p) => p.status === f).length}
                  </span>
                </button>
              ))}
            </div>
            {/* Search */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <SearchIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
                <input
                  value={archiveQuery}
                  onChange={(e) => setArchiveQuery(e.target.value)}
                  placeholder="Search name or ID..."
                  className="w-52 rounded-xl border border-white/[0.06] bg-[#0a0a0a] py-[7px] pl-9 pr-3 text-[11px] text-zinc-200 outline-none transition-all placeholder:text-zinc-700 focus:border-[#c4a882]/30"
                />
              </div>
              <select
                value={archiveSort}
                onChange={(e) => setArchiveSort(e.target.value as "name" | "date" | "status")}
                className="rounded-xl border border-white/[0.06] bg-[#0a0a0a] px-2.5 py-[7px] text-[11px] text-zinc-300 outline-none transition-all focus:border-[#c4a882]/30"
              >
                <option value="date">Newest</option>
                <option value="name">Name</option>
                <option value="status">Status</option>
              </select>
            </div>
          </div>
          {/* Filters row */}
          <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.04] px-4 py-3">
            {(["all", "queue", "progress", "done"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setArchive3dFilter(f)}
                className={`rounded-full border px-3 py-[5px] text-[10px] font-semibold uppercase tracking-[0.08em] transition-all duration-200 ${
                  archive3dFilter === f
                    ? "border-[#c4a882]/25 bg-[#c4a882]/[0.08] text-[#c4a882] shadow-[0_0_12px_rgba(196,168,130,0.08)]"
                    : "border-white/[0.04] bg-transparent text-zinc-600 hover:border-white/[0.08] hover:text-zinc-400"
                }`}
              >
                {f === "all" ? "All 3D" : f === "queue" ? "Queue" : f === "progress" ? "Processing" : "Completed"}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-zinc-500">
                <input
                  type="checkbox"
                  checked={showIncompleteOnly}
                  onChange={(e) => setShowIncompleteOnly(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-white/[0.08] bg-[#0a0a0a] text-[#c4a882] accent-[#c4a882]"
                />
                Incomplete only
              </label>
            </div>
          </div>
        </div>

        {/* Selection bar */}
        {archiveSelected.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.04] bg-gradient-to-r from-[#0c0c0c] to-[#080808] px-4 py-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.03)]">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="font-semibold text-zinc-300">{archiveSelected.size} selected</span>
              <button type="button" onClick={deselectAll} className="text-[#c4a882] underline underline-offset-2 hover:text-[#d4b896]">Deselect all</button>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setArchiveBatchAction("archive")} disabled={isBatchProcessing} className="rounded-lg border border-rose-400/15 bg-rose-400/[0.05] px-3 py-[6px] text-[11px] font-medium text-rose-300 transition-all hover:bg-rose-400/10 disabled:opacity-40">Batch Archive</button>
              <button type="button" onClick={() => setArchiveBatchAction("activate")} disabled={isBatchProcessing} className="rounded-lg border border-emerald-400/15 bg-emerald-400/[0.05] px-3 py-[6px] text-[11px] font-medium text-emerald-300 transition-all hover:bg-emerald-400/10 disabled:opacity-40">Batch Activate</button>
            </div>
          </div>
        )}

        {/* Patient Grid */}
        {filteredArchive.length === 0 ? (
          <div className="rounded-[20px] border border-white/[0.04] bg-gradient-to-b from-[#0a0a0a] to-[#050505] py-20 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02] shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]">
              <ClipboardIcon size={24} className="text-zinc-600" />
            </div>
            <p className="mt-4 text-[15px] font-medium text-zinc-400">No patients found</p>
            <p className="mt-1 text-[13px] text-zinc-600">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <>
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-zinc-500">
              <input
                type="checkbox"
                checked={filteredArchive.length > 0 && filteredArchive.every((p) => archiveSelected.has(p.id))}
                onChange={(e) => e.target.checked ? selectAllVisible() : deselectAll()}
                className="h-3.5 w-3.5 rounded border-white/[0.08] bg-[#0a0a0a] text-[#c4a882] accent-[#c4a882]"
              />
              Select all visible
            </label>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredArchive.map((p) => {
                const isSelected = archiveSelected.has(p.id);
                const score = completenessScore(p);
                const threeDBadge = threeDBadgeLabel(p);
                return (
                  <div
                    key={p.id}
                    className={`group relative rounded-[16px] border p-4 transition-all duration-300 ${
                      p.status === "passive" ? "border-white/[0.03] bg-gradient-to-b from-[#060606] to-[#030303]" : "border-white/[0.05] bg-gradient-to-b from-[#0a0a0a] to-[#060606]"
                    } ${isSelected ? "ring-1 ring-[#c4a882]/30" : "hover:border-white/[0.08] hover:shadow-[0_8px_32px_rgba(0,0,0,0.4)]"}`}
                  >
                    {/* Top row */}
                    <div className="mb-3 flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <label className="flex cursor-pointer items-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelection(p.id)}
                            className="h-3.5 w-3.5 rounded border-white/[0.08] bg-[#0a0a0a] text-[#c4a882] accent-[#c4a882]"
                          />
                        </label>
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#c4a882]/25 to-[#c4a882]/10 text-[13px] font-bold text-[#c4a882] shadow-[0_0_12px_rgba(196,168,130,0.1)]">
                          {p.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className={`block text-[10px] font-semibold ${p.status === "active" ? "text-emerald-400" : "text-zinc-600"}`}>{p.status === "active" ? "Active" : "Archived"}</span>
                          <span className="block text-[10px] text-zinc-700">{formatDisplayDate(p.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <h4 className="truncate text-[15px] font-semibold text-zinc-200">
                      {archiveQuery ? highlight(p.fullName, archiveQuery) : p.fullName}
                    </h4>
                    <p className="mt-0.5 text-[10px] tabular-nums text-zinc-700">ID: {p.id}</p>

                    {/* Completeness Bar */}
                    <div className="mt-3">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${score}%`, background: score >= 80 ? "#34d399" : score >= 50 ? "#fbbf24" : "#e0526a" }}
                        />
                      </div>
                      <span className="mt-1 block text-[10px] tabular-nums text-zinc-600">{score}% complete</span>
                    </div>

                    {/* Clinical snippet */}
                    {(p.clinical?.radiologySummary || "").trim().length > 0 && (
                      <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-zinc-600">
                        {(p.clinical?.radiologySummary || "").slice(0, 90)}{(p.clinical?.radiologySummary || "").length > 90 ? "..." : ""}
                      </p>
                    )}

                    {/* Tags */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Tag text={p.age ? `${p.age} yrs` : "—"} />
                      <Tag text={p.gender || "—"} />
                      <Tag text={p.bloodType || "—"} />
                      {(p.timeline || []).length > 0 && <Tag icon={<CalendarIcon size={10} />} text={`${p.timeline.length} events`} />}
                      {threeDBadge && (
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[10px] font-semibold ${badgeColor(threeDBadge.color)}`}>
                          {threeDBadge.text}
                        </span>
                      )}
                      {p.reportsFileUrl && <Tag icon={<FileTextIcon size={10} />} text="Reports" />}
                      {p.radiologyFileUrl && <Tag icon={<FileTextIcon size={10} />} text="Imaging" />}
                      {p.protocolFileUrl && <Tag icon={<ClipboardIcon size={10} />} text="Protocol" />}
                      {p.geneticsFileUrl && <Tag icon={<DnaIcon size={10} />} text="Genetics" />}
                    </div>

                    {/* Actions */}
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openArchiveConfirm(p, p.status === "active" ? "archive" : "activate")}
                        className={`rounded-lg px-3 py-[5px] text-[11px] font-medium transition-all duration-200 ${
                          p.status === "active"
                            ? "border border-rose-400/15 bg-rose-400/[0.05] text-rose-300 hover:bg-rose-400/10"
                            : "border border-emerald-400/15 bg-emerald-400/[0.05] text-emerald-300 hover:bg-emerald-400/10"
                        }`}
                      >
                        {p.status === "active" ? "Archive" : "Re-activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDetailDrawerPatient(p); setDetailTab("overview"); }}
                        className="rounded-lg px-3 py-[5px] text-[11px] font-medium text-zinc-500 transition-all duration-200 hover:bg-white/[0.03] hover:text-zinc-300"
                      >
                        Quick View
                      </button>
                      <button
                        type="button"
                        onClick={() => router.push(`/dashboard/doctor/patient/${encodeURIComponent(p.id)}`)}
                        className="ml-auto rounded-lg p-1.5 text-zinc-600 transition-colors hover:text-zinc-300"
                        title="Open full detail page"
                      >
                        <ExternalLinkIcon size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── Single Confirm Modal — Premium Glass ── */}
        {showArchiveConfirm && archiveConfirmPatient && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xl">
            <div className="w-full max-w-sm rounded-[20px] border border-white/[0.07] bg-gradient-to-b from-[#0c0c0c] to-[#060606] p-6 shadow-[0_32px_80px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.04)]">
              <h3 className="text-[15px] font-semibold text-[#e8e4df]">
                {archiveConfirmAction === "archive" ? "Archive Patient?" : "Re-activate Patient?"}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-zinc-500">
                {archiveConfirmAction === "archive"
                  ? `"${archiveConfirmPatient.fullName}" will be moved to the archive and removed from active supervision.`
                  : `"${archiveConfirmPatient.fullName}" will return to active supervision.`}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setShowArchiveConfirm(false)} className="rounded-xl border border-white/[0.07] px-4 py-2 text-[11px] font-medium text-zinc-400 transition-all hover:bg-white/[0.03] hover:text-zinc-200">Cancel</button>
                <button
                  type="button"
                  onClick={() => { void togglePatientStatus(archiveConfirmPatient.id, archiveConfirmAction === "archive" ? "passive" : "active"); setShowArchiveConfirm(false); }}
                  className={`rounded-xl px-4 py-2 text-[11px] font-semibold transition-all ${archiveConfirmAction === "archive" ? "bg-rose-400/10 text-rose-300 hover:bg-rose-400/20" : "bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20"}`}
                >
                  {archiveConfirmAction === "archive" ? "Archive" : "Re-activate"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Batch Confirm Modal — Premium Glass ── */}
        {archiveBatchAction && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xl">
            <div className="w-full max-w-sm rounded-[20px] border border-white/[0.07] bg-gradient-to-b from-[#0c0c0c] to-[#060606] p-6 shadow-[0_32px_80px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.04)]">
              <h3 className="text-[15px] font-semibold text-[#e8e4df]">{archiveBatchAction === "archive" ? "Batch Archive?" : "Batch Activate?"}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-zinc-500">
                {archiveBatchAction === "archive"
                  ? `This will archive ${archiveSelected.size} selected patient${archiveSelected.size !== 1 ? "s" : ""}.`
                  : `This will activate ${archiveSelected.size} selected patient${archiveSelected.size !== 1 ? "s" : ""}.`}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setArchiveBatchAction(null)} disabled={isBatchProcessing} className="rounded-xl border border-white/[0.07] px-4 py-2 text-[11px] font-medium text-zinc-400 transition-all hover:bg-white/[0.03] disabled:opacity-40">Cancel</button>
                <button type="button" onClick={() => void batchToggleStatus(Array.from(archiveSelected), archiveBatchAction === "archive" ? "passive" : "active")} disabled={isBatchProcessing} className={`rounded-xl px-4 py-2 text-[11px] font-semibold transition-all ${archiveBatchAction === "archive" ? "bg-rose-400/10 text-rose-300 hover:bg-rose-400/20" : "bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20"} disabled:opacity-40`}>
                  {isBatchProcessing ? "Processing..." : (archiveBatchAction === "archive" ? "Batch Archive" : "Batch Activate")}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Detail Drawer — Premium Glass ── */}
        {detailDrawerPatient && (
          <>
            <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-md" onClick={() => setDetailDrawerPatient(null)} />
            <aside className="absolute right-0 top-0 z-40 h-full w-[28rem] max-w-full border-l border-white/[0.05] bg-gradient-to-b from-[#080808] to-[#040404] shadow-[0_0_60px_rgba(0,0,0,0.5)]">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/[0.04] px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#c4a882]/25 to-[#c4a882]/10 text-[13px] font-bold text-[#c4a882] shadow-[0_0_12px_rgba(196,168,130,0.1)]">
                    {detailDrawerPatient.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="truncate text-[13px] font-semibold text-[#e8e4df]">{detailDrawerPatient.fullName}</h3>
                    <span className={`text-[10px] font-semibold ${detailDrawerPatient.status === "active" ? "text-emerald-400" : "text-zinc-600"}`}>{detailDrawerPatient.status === "active" ? "Active" : "Archived"}</span>
                  </div>
                </div>
                <button type="button" onClick={() => setDetailDrawerPatient(null)} className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/[0.04] hover:text-zinc-300">
                  <XIcon size={16} />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-0 border-b border-white/[0.04] px-5">
                {(["overview", "files", "timeline"] as const).map((tab) => (
                  <button key={tab} type="button" onClick={() => setDetailTab(tab)} className={`relative px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide transition-colors ${detailTab === tab ? "text-[#c4a882]" : "text-zinc-600 hover:text-zinc-400"}`}>
                    {tab}
                    {detailTab === tab && <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-t bg-[#c4a882]" />}
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="space-y-5 overflow-y-auto p-5">
                {detailTab === "overview" && (
                  <>
                    <DrawerSection title="Demographics" rows={[
                      ["Age", String(detailDrawerPatient.age ?? "—")],
                      ["Gender", detailDrawerPatient.gender || "—"],
                      ["Blood", detailDrawerPatient.bloodType || "—"],
                      ["Case ID", detailDrawerPatient.id],
                    ]} />
                    <DrawerSection title="Contact" rows={[
                      ["WhatsApp", detailDrawerPatient.contactWhatsApp || "—"],
                      ["Email", detailDrawerPatient.contactEmail || "—"],
                    ]} />
                    <DrawerSection title="3D Reconstruction" rows={[
                      ["Status", detailDrawerPatient.threeDStatus.replace("_", " ")],
                      ["ETA", detailDrawerPatient.eta3d || "—"],
                    ]} />
                    {detailDrawerPatient.parsedClinicalData && (
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">Clinical Summary</span>
                        <pre className="mt-2 max-h-48 overflow-auto rounded-xl border border-white/[0.05] bg-[#0a0a0a] p-3 text-[11px] leading-relaxed text-zinc-400">{detailDrawerPatient.parsedClinicalData}</pre>
                      </div>
                    )}
                  </>
                )}
                {detailTab === "files" && (
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">Files</span>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {detailDrawerPatient.reportsFileUrl && <FileTag icon={<FileTextIcon size={12} />} text="Reports" href={detailDrawerPatient.reportsFileUrl} />}
                      {detailDrawerPatient.radiologyFileUrl && <FileTag icon={<FileTextIcon size={12} />} text="Imaging" href={detailDrawerPatient.radiologyFileUrl} />}
                      {detailDrawerPatient.protocolFileUrl && <FileTag icon={<ClipboardIcon size={12} />} text="Protocol" href={detailDrawerPatient.protocolFileUrl} />}
                      {detailDrawerPatient.geneticsFileUrl && <FileTag icon={<DnaIcon size={12} />} text="Genetics" href={detailDrawerPatient.geneticsFileUrl} />}
                      {!detailDrawerPatient.reportsFileUrl && !detailDrawerPatient.radiologyFileUrl && !detailDrawerPatient.protocolFileUrl && !detailDrawerPatient.geneticsFileUrl && <span className="text-[12px] text-zinc-700">No files uploaded</span>}
                    </div>
                  </div>
                )}
                {detailTab === "timeline" && (
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">Timeline</span>
                    <div className="mt-3 space-y-3">
                      {(!detailDrawerPatient.timeline || detailDrawerPatient.timeline.length === 0) && (
                        <span className="text-[12px] text-zinc-700">No timeline events</span>
                      )}
                      {detailDrawerPatient.timeline?.map((t, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <div className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c4a882]/20 bg-[#c4a882]/[0.06]">
                            <CircleDotIcon size={8} className="text-[#c4a882]" />
                          </div>
                          <span className="text-[12px] leading-relaxed text-zinc-500">{t}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer actions */}
              <div className="border-t border-white/[0.04] p-4">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setSelectedPatientId(detailDrawerPatient.id); setActiveMenu("contextual-ai-chat"); setDetailDrawerPatient(null); }} className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] font-medium text-zinc-300 transition-all hover:bg-white/[0.04]">
                    <ChatIcon size={13} /> AI Chat
                  </button>
                  <button type="button" onClick={() => { router.push(`/dashboard/doctor/patient/${encodeURIComponent(detailDrawerPatient.id)}`); setDetailDrawerPatient(null); }} className="inline-flex items-center gap-1.5 rounded-xl border border-[#c4a882]/20 bg-[#c4a882]/[0.06] px-3 py-2 text-[11px] font-medium text-[#c4a882] transition-all hover:bg-[#c4a882]/10">
                    Full Detail <ArrowRightIcon size={12} />
                  </button>
                  <button type="button" onClick={() => { openArchiveConfirm(detailDrawerPatient, detailDrawerPatient.status === "active" ? "archive" : "activate"); setDetailDrawerPatient(null); }} className={`rounded-xl px-3 py-2 text-[11px] font-medium transition-all ${detailDrawerPatient.status === "active" ? "border border-rose-400/15 bg-rose-400/[0.05] text-rose-300 hover:bg-rose-400/10" : "border border-emerald-400/15 bg-emerald-400/[0.05] text-emerald-300 hover:bg-emerald-400/10"}`}>
                    {detailDrawerPatient.status === "active" ? "Archive" : "Re-activate"}
                  </button>
                </div>
              </div>
            </aside>
          </>
        )}

        {/* Compare Panel */}
        {showComparePanel && comparePatients[0] && (
          <>
            <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-md" onClick={() => setArchiveSelected(new Set())} />
            <aside className="absolute right-0 top-0 z-40 h-full w-[32rem] max-w-full border-l border-white/[0.05] bg-gradient-to-b from-[#080808] to-[#040404] shadow-[0_0_60px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between border-b border-white/[0.04] px-5 py-4">
                <h3 className="text-[13px] font-semibold text-[#e8e4df]">Compare Patients</h3>
                <button type="button" onClick={() => setArchiveSelected(new Set())} className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300"><XIcon size={16} /></button>
              </div>
              <div className="grid h-[calc(100%-56px)] grid-cols-2 divide-x divide-white/[0.04] overflow-y-auto">
                {[0, 1].map((idx) => {
                  const cp = comparePatients[idx];
                  if (!cp) return (
                    <div key={idx} className="flex items-center justify-center p-6 text-center">
                      <p className="text-[13px] text-zinc-600">Select another patient to compare</p>
                    </div>
                  );
                  return (
                    <div key={idx} className="space-y-5 p-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#c4a882]/25 to-[#c4a882]/10 text-[13px] font-bold text-[#c4a882]">
                          {cp.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[13px] font-semibold text-zinc-200">{cp.fullName}</p>
                          <p className="text-[10px] tabular-nums text-zinc-700">{cp.id}</p>
                        </div>
                      </div>
                      <CompareSection title="Demographics" rows={[["Age", String(cp.age ?? "—")], ["Gender", cp.gender || "—"], ["Blood", cp.bloodType || "—"]]} />
                      <CompareSection title="Clinical" rows={[["3D Status", cp.threeDStatus.replace("_", " ")], ["ETA", cp.eta3d || "—"], ["Status", cp.status], ["Data", `${completenessScore(cp)}% complete`]]} />
                      <CompareSection title="Contact" rows={[["WhatsApp", cp.contactWhatsApp || "—"], ["Email", cp.contactEmail || "—"]]} />
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">Files</span>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {cp.reportsFileUrl && <span className="rounded-full border border-white/[0.05] bg-white/[0.02] px-2 py-[3px] text-[10px] text-zinc-400"><FileTextIcon size={10} /> Reports</span>}
                          {cp.radiologyFileUrl && <span className="rounded-full border border-white/[0.05] bg-white/[0.02] px-2 py-[3px] text-[10px] text-zinc-400"><FileTextIcon size={10} /> Imaging</span>}
                          {cp.protocolFileUrl && <span className="rounded-full border border-white/[0.05] bg-white/[0.02] px-2 py-[3px] text-[10px] text-zinc-400"><ClipboardIcon size={10} /> Protocol</span>}
                          {cp.geneticsFileUrl && <span className="rounded-full border border-white/[0.05] bg-white/[0.02] px-2 py-[3px] text-[10px] text-zinc-400"><DnaIcon size={10} /> Genetics</span>}
                          {!cp.reportsFileUrl && !cp.radiologyFileUrl && !cp.protocolFileUrl && !cp.geneticsFileUrl && <span className="text-[11px] text-zinc-700">None</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Subcomponents ── */

function Tag({ text, icon }: { text: string; icon?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.05] bg-white/[0.02] px-2 py-[3px] text-[10px] text-zinc-500">
      {icon} {text}
    </span>
  );
}

function FileTag({ text, icon, href }: { text: string; icon: React.ReactNode; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-[5px] text-[11px] text-zinc-400 transition-all hover:bg-white/[0.04] hover:text-zinc-200">
      {icon} {text}
    </a>
  );
}

function highlight(text: string, query: string) {
  try {
    const safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = text.split(new RegExp(`(${safe})`, "gi"));
    return parts.map((part, i) => part.toLowerCase() === query.toLowerCase() ? <mark key={i} className="rounded bg-[#c4a882]/20 px-0.5 text-[#c4a882]">{part}</mark> : <span key={i}>{part}</span>);
  } catch { return text; }
}

function DrawerSection({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">{title}</span>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {rows.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-2.5">
            <span className="block text-[10px] text-zinc-700">{k}</span>
            <span className="block text-[12px] font-medium text-zinc-300">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CompareSection({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">{title}</span>
      <div className="mt-2 space-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between rounded-lg border border-white/[0.03] bg-white/[0.01] px-2.5 py-1.5">
            <span className="text-[10px] text-zinc-700">{k}</span>
            <span className="text-[12px] text-zinc-300">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  );
}
