"use client";

import { useRef, useEffect } from "react";
import type { PatientRecord } from "./types";
import { RefreshIcon, ArrowRightIcon, CheckIcon, ClockIcon, ActivityIcon, BoxIcon, AlertCircleIcon, CheckCircleIcon, ZapIcon, InfoIcon } from "./icons";
import type { MenuKey } from "./types";

function eventIconAndColor(text: string) {
  const t = text.toLowerCase();
  if (t.includes("completed") || t.includes("done") || t.includes("success"))
    return { icon: <CheckCircleIcon size={12} />, color: "text-emerald-400", bg: "bg-emerald-400", ring: "ring-emerald-400/20" };
  if (t.includes("failed") || t.includes("error"))
    return { icon: <AlertCircleIcon size={12} />, color: "text-rose-400", bg: "bg-rose-400", ring: "ring-rose-400/20" };
  if (t.includes("3d") || t.includes("reconstruction") || t.includes("model"))
    return { icon: <BoxIcon size={12} />, color: "text-sky-400", bg: "bg-sky-400", ring: "ring-sky-400/20" };
  if (t.includes("urgent") || t.includes("critical") || t.includes("emergency"))
    return { icon: <ZapIcon size={12} />, color: "text-rose-400", bg: "bg-rose-400", ring: "ring-rose-400/20" };
  if (t.includes("update") || t.includes("status"))
    return { icon: <InfoIcon size={12} />, color: "text-[#c9b896]", bg: "bg-[#c9b896]", ring: "ring-[#c9b896]/20" };
  return { icon: <ActivityIcon size={12} />, color: "text-[#c9b896]", bg: "bg-[#c9b896]", ring: "ring-[#c9b896]/20" };
}

export default function StatusUpdatesPanel({
  patients,
  statusPatientId,
  setStatusPatientId,
  statusText,
  setStatusText,
  postStatusUpdate,
  refreshStatusFeed,
  statusFeed,
  setActiveMenu,
}: {
  patients: PatientRecord[];
  statusPatientId: string;
  setStatusPatientId: (id: string) => void;
  statusText: string;
  setStatusText: React.Dispatch<React.SetStateAction<string>>;
  postStatusUpdate: () => Promise<void>;
  refreshStatusFeed: () => Promise<void>;
  statusFeed: string[];
  setActiveMenu: (k: MenuKey) => void;
}) {
  const activePatients = patients.filter((p) => p.status === "active");
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [statusFeed]);

  return (
    <div className="space-y-6 p-5 md:p-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#e8e4df]">Status Updates</h2>
          <p className="mt-1 text-sm text-[#5c5755]">Published to the patient&apos;s portal account</p>
        </div>
        <button
          type="button"
          onClick={() => void refreshStatusFeed()}
          className="glass-btn p-2 text-[#5c5755]"
          title="Refresh feed"
        >
          <RefreshIcon size={16} />
        </button>
      </div>

      {/* Patient Picker */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#5c5755]">Select patient</span>
        {activePatients.length === 0 ? (
          <p className="text-sm text-[#9c9590]">
            No active patients.{" "}
            <button type="button" onClick={() => setActiveMenu("add-patient")} className="font-medium text-[#c9b896] underline underline-offset-2 hover:text-[#eaddcf]">
              Add one <ArrowRightIcon size={12} className="inline" />
            </button>
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activePatients.map((p) => {
              const isSelected = statusPatientId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setStatusPatientId(p.id)}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    isSelected
                      ? "border-[#c9b896]/30 bg-[#c9b896]/[0.06]"
                      : "glass-panel hover:border-white/10 hover:bg-white/[0.02]"
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c9b896]/25 to-[#c9b896]/10 text-xs font-bold text-[#c9b896]">
                    {p.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className={`block truncate text-sm font-medium ${isSelected ? "text-[#e8e4df]" : "text-[#e8e4df]"}`}>{p.fullName}</span>
                    <span className="block truncate text-[10px] tabular-nums text-[#5c5755]">{p.id}</span>
                  </div>
                  {isSelected && <CheckIcon size={16} className="shrink-0 text-[#c9b896]" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="glass-panel p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#c9b896]/25 to-[#c9b896]/10 text-xs font-bold text-[#c9b896]">
            {(() => {
              const sp = patients.find((p) => p.id === statusPatientId);
              return sp ? sp.fullName.charAt(0).toUpperCase() : "?";
            })()}
          </div>
          <div className="text-sm">
            <span className="text-[#5c5755]">To:</span>{" "}
            <span className="font-medium text-[#e8e4df]">
              {(() => {
                const sp = patients.find((p) => p.id === statusPatientId);
                return sp ? sp.fullName : "Select a patient";
              })()}
            </span>
          </div>
        </div>
        <textarea
          value={statusText}
          onChange={(e) => setStatusText(e.target.value.slice(0, 5000))}
          placeholder="Write a clinical update for the patient portal..."
          className="glass-input w-full px-3 py-2.5 text-sm text-[#e8e4df] placeholder:text-[#5c5755]"
          rows={4}
        />
        <div className="mt-3 flex items-center justify-between">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#5c5755] transition-colors hover:text-[#9c9590]">
            <PaperclipSVG />
            <span>Attach files</span>
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.dicom,.dcm,.txt"
              className="sr-only"
              onChange={(e) => {
                const files = e.target.files;
                if (files && files.length > 0) {
                  const names = Array.from(files).map((f) => f.name).join(", ");
                  setStatusText((prev) => prev + (prev ? "\n" : "") + `Attached: ${names}`);
                }
                e.target.value = "";
              }}
            />
          </label>
          <div className="flex items-center gap-3">
            <span className="text-[11px] tabular-nums text-[#5c5755]">{statusText.length}/5000</span>
            <button
              type="button"
              onClick={postStatusUpdate}
              disabled={!statusPatientId || !statusText.trim()}
              className="gold-btn px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Publish Update
            </button>
          </div>
        </div>
      </div>

      {/* Feed — Timeline */}
      <div className="glass-panel p-4">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#e8e4df]">Published Updates</h4>
          <span className="rounded-full bg-white/[0.03] px-2 py-0.5 text-[11px] font-bold text-[#5c5755]">{statusFeed.length}</span>
        </div>
        {statusFeed.length === 0 ? (
          <div className="py-10 text-center">
            <ClockIcon size={32} className="mx-auto mb-3 text-[#5c5755]" />
            <p className="text-sm text-[#9c9590]">No updates published yet.</p>
            <p className="mt-1 text-xs text-[#5c5755]">Select a patient and write your first update.</p>
          </div>
        ) : (
          <div ref={feedRef} className="max-h-[32rem] overflow-y-auto pr-1">
            <div className="space-y-0">
              {(() => {
                const parsed = statusFeed.map((item) => {
                  const match = item.match(/^(.+?) \· (.+?): (.+)$/);
                  if (match) return { date: match[1].trim(), patientName: match[2].trim(), text: match[3].trim(), raw: item };
                  return { date: "", patientName: "", text: item, raw: item };
                });
                let lastDate = "";
                return parsed.map((entry, idx) => {
                  const showDateBadge = entry.date && entry.date !== lastDate;
                  if (showDateBadge) lastDate = entry.date;
                  const { icon, color, bg, ring } = eventIconAndColor(entry.text);
                  return (
                    <div key={idx}>
                      {showDateBadge && (
                        <div className="my-3 text-center text-[10px] font-semibold uppercase tracking-widest text-[#5c5755]">
                          {entry.date}
                        </div>
                      )}
                      <div className="group flex gap-4 animate-fadeInUp" style={{ animationDelay: `${Math.min(idx * 0.04, 0.4)}s` }}>
                        {/* Timeline connector */}
                        <div className="flex flex-col items-center pt-1.5">
                          <div className={`flex h-6 w-6 items-center justify-center rounded-full ${bg} ring-2 ${ring}`}>
                            <span className="text-[#050508]">{icon}</span>
                          </div>
                          {idx < parsed.length - 1 && <div className="my-1 w-px flex-1 bg-white/[0.04]" />}
                        </div>
                        {/* Event card */}
                        <div className="mb-3 flex-1">
                          <div className="glass-panel tilt-card cursor-default p-3 transition-all duration-300 hover:border-white/[0.08]">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-xs font-semibold ${color}`}>{entry.patientName || "Update"}</span>
                            </div>
                            <p className="mt-1 text-sm text-[#9c9590] leading-relaxed">{entry.text}</p>
                            {/* Hover-revealed timestamp / details */}
                            <div className="mt-2 h-0 overflow-hidden text-[10px] text-[#5c5755] opacity-0 transition-all duration-300 group-hover:h-auto group-hover:opacity-100">
                              <div className="flex items-center gap-2 border-t border-white/[0.04] pt-2">
                                {!entry.patientName && entry.date && <span>{entry.date}</span>}
                                <span className="tabular-nums">Event #{idx + 1}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PaperclipSVG() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </svg>
  );
}
