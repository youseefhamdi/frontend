import { useState, useEffect } from "react";
import type { PatientClinical, PatientRecord, ThreeDStatus, ChatMessage, DocChatHistoryItem } from "./types";

export function docHistoryKey(patientId: string) {
  return `gida_doc_chat_history_${patientId}`;
}

export function getDocChatHistory(patientId: string): DocChatHistoryItem[] {
  try {
    const raw = localStorage.getItem(docHistoryKey(patientId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DocChatHistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export function saveDocChatHistory(patientId: string, items: DocChatHistoryItem[]) {
  try { localStorage.setItem(docHistoryKey(patientId), JSON.stringify(items)); } catch {}
}

export function docHistoryTitle(msgs: ChatMessage[]): string {
  const first = msgs.find((m) => m.sender === "doctor");
  const raw = first?.text?.trim() ?? "";
  return raw.length > 42 ? raw.slice(0, 42) + "…" : raw || "New Chat";
}

export function docTodayLabel(d: string): string {
  const date = new Date(d);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  if (new Date(now.getTime() - 86400000).toDateString() === date.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function emptyClinical(): PatientClinical {
  return { reportsSummary: "", radiologySummary: "", protocolSummary: "", geneticsSummary: "" };
}

export function normalizeThreeDStatus(row: Record<string, unknown>): ThreeDStatus {
  const v = String(row.threeDStatus ?? "").trim().toLowerCase().replace(/-/g, "_");
  if (v === "not_started" || v === "in_progress" || v === "finished") return v;
  if (row.threeDReady === true) return "finished";
  return "not_started";
}

export function patientHasRadiologyFor3dQueue(p: PatientRecord): boolean {
  if (p.radiologyFileUrl) return true;
  return Boolean((p.clinical?.radiologySummary || "").trim().length > 0);
}

export function downloadPlaceholderObjFile(caseId: string, patientName: string) {
  const base = `${patientName.replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_") || "patient"}-${caseId}`.replace(/[^\w.-]+/g, "_");
  const text = "# GidaAI placeholder mesh (demo)\n# Replace with output from your clinical 3D reconstruction pipeline.\no demo_cube\nv 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n";
  const blob = new Blob([text], { type: "model/obj" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${base}-model.obj`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatDisplayDate(isoOrText: string): string {
  if (!isoOrText) return "";
  const d = new Date(isoOrText);
  if (!Number.isNaN(d.getTime())) return d.toLocaleString();
  return isoOrText;
}

export function rowToPatient(row: Record<string, unknown>): PatientRecord {
  const c = (row.clinical as Record<string, unknown> | undefined) || {};
  const ageRaw = row.age;
  let age: number | null = null;
  if (typeof ageRaw === "number" && Number.isFinite(ageRaw)) age = ageRaw;
  else if (ageRaw != null && String(ageRaw).trim() !== "") {
    const n = Number(ageRaw);
    if (Number.isFinite(n)) age = n;
  }
  return {
    id: String(row.id ?? ""),
    fullName: String(row.fullName ?? "Unknown"),
    age,
    gender: String(row.gender ?? ""),
    bloodType: String(row.bloodType ?? ""),
    status: row.status === "passive" ? "passive" : "active",
    createdAt: formatDisplayDate(String(row.createdAt ?? "")),
    timeline: Array.isArray(row.timeline) ? row.timeline.map(String) : [],
    eta3d: row.eta3d ? String(row.eta3d) : undefined,
    threeDStatus: normalizeThreeDStatus(row),
    closedAt: row.closedAt ? formatDisplayDate(String(row.closedAt)) : undefined,
    contactWhatsApp: String(row.contactWhatsApp ?? ""),
    contactEmail: String(row.contactEmail ?? ""),
    parsedClinicalData: String(row.parsedClinicalData ?? ""),
    clinicalSummaryForAi: String(row.clinicalSummaryForAi ?? ""),
    reportsFileUrl: row.reportsFileUrl ? String(row.reportsFileUrl) : null,
    radiologyFileUrl: row.radiologyFileUrl ? String(row.radiologyFileUrl) : null,
    protocolFileUrl: row.protocolFileUrl ? String(row.protocolFileUrl) : null,
    geneticsFileUrl: row.geneticsFileUrl ? String(row.geneticsFileUrl) : null,
    clinical: {
      reportsSummary: String(c.reportsSummary ?? ""),
      radiologySummary: String(c.radiologySummary ?? ""),
      protocolSummary: String(c.protocolSummary ?? ""),
      geneticsSummary: String(c.geneticsSummary ?? ""),
    },
  };
}

export function rowToChatMessage(row: Record<string, unknown>): ChatMessage {
  return {
    sender: row.sender === "agent" ? "agent" : "doctor",
    text: String(row.text ?? ""),
    at: formatDisplayDate(String(row.at ?? "")),
  };
}

export function completenessScore(p: PatientRecord): number {
  let score = 0; let total = 10;
  if (p.fullName.trim()) score++;
  if (p.age != null) score++;
  if (p.gender) score++;
  if (p.bloodType) score++;
  if ((p.contactWhatsApp || "").trim() || (p.contactEmail || "").trim()) score++;
  if (p.clinical?.reportsSummary?.trim() || p.reportsFileUrl) score++;
  if (p.clinical?.radiologySummary?.trim() || p.radiologyFileUrl) score++;
  if (p.clinical?.protocolSummary?.trim() || p.protocolFileUrl) score++;
  if (p.clinical?.geneticsSummary?.trim() || p.geneticsFileUrl) score++;
  if ((p.timeline || []).length > 0) score++;
  return Math.round((score / total) * 100);
}

export function isIncomplete(p: PatientRecord): boolean {
  return completenessScore(p) < 60;
}

export function useCountUp(target: number, duration = 800, delay = 0) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (target === 0) { setVal(0); return; }
    let raf = 0;
    const startTime = performance.now() + delay;
    const tick = (now: number) => {
      if (now < startTime) { raf = requestAnimationFrame(tick); return; }
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(eased * target));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, delay]);
  return val;
}

