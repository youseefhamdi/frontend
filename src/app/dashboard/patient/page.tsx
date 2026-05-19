"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";

import styles from "./patient-dashboard.module.css";
import { forceLogoutAndRedirect } from "@/lib/auth-cookie";
import { patientApi } from "@/lib/patient-api";

export interface PatientDashboardData {
  patient_name: string;
  doctor_name?: string;
  three_d_status: "not_started" | "in_progress" | "completed";
  radiology_summary: string;
  doctor_instructions: string[];
  progress_milestones: { label: string; date: string; done: boolean }[];
  motivation: {
    verse: string;
    verse_translation: string;
    hadith: string;
    success_stories: { patient: string; story: string }[];
  };
}

type PatientDashboardPayload = PatientDashboardData & { case_public_id?: string | null };

type TabKey = "companion" | "reports" | "instructions";
type Lang = "en" | "ar";
type Theme = "dark" | "light";

type ChatRow = { sender: string; text: string; at: string };

const COPY = {
  en: {
    tabs: { companion: "Companion", reports: "Reports", instructions: "Instructions" },
    patientPortal: "Patient Portal",
    yourCareContext: "Your care context",
    loading: "Loading…",
    signInToLoad: "Sign in to load your surgical console.",
    welcome: "Welcome",
    signInNeeded: "Please sign in as a patient to load your console.",
    retry: "Retry",
    patientSignIn: "Patient sign-in",
    noCaseChat:
      "No doctor case is linked to your portal email yet — you can still chat here. When your doctor adds your email to a case, this tab uses the same style of assistant with your case imaging on file.",
    contextTitle: "Assistant context (system prompt + radiology)",
    loadingConversation: "Loading conversation…",
    helloSupport: "Hello — I'm here to support you in plain language.",
    imagingContext: "Replies use your imaging summary as gentle context (not a diagnosis).",
    messagePlaceholder: "Message your companion…",
    send: "Send",
    sending: "Sending…",
    progressHint: "Accent glow: completed · Pulsing accent: 3D in motion.",
    noMilestones: "No milestones yet — your team will add them as your case moves.",
    noInstructions: "No written instructions yet — check back after your next visit.",
    stage: "3D Stage",
    viewModel: "View 3D Model",
    spiritualCard: "Spiritual card",
    explanation: "Explanation",
    hideExplanation: "Hide explanation",
    reflection: "Reflection",
    successStories: "Success stories",
    scrollStories: "Scroll horizontally on small screens",
    fallbackStory: "Your story belongs here next.",
    motivationTip:
      "You are not alone. Small daily steps, rest, hydration, and writing your questions for the doctor can reduce stress and improve confidence.",
  },
  ar: {
    tabs: { companion: "المساعد", reports: "التقارير", instructions: "تعليمات الطبيب" },
    patientPortal: "بوابة المريض",
    yourCareContext: "ملخص حالتك",
    loading: "جاري التحميل…",
    signInToLoad: "سجل الدخول لفتح لوحة المتابعة.",
    welcome: "مرحباً",
    signInNeeded: "يرجى تسجيل الدخول كمريض لعرض اللوحة.",
    retry: "إعادة المحاولة",
    patientSignIn: "تسجيل دخول المريض",
    noCaseChat:
      "لا توجد حالة مربوطة بإيميلك حالياً — لكن يمكنك التحدث مع المساعد الآن. عند ربط حالتك من الطبيب، سيتحدث المساعد بسياق الأشعة الخاص بك.",
    contextTitle: "سياق المساعد (النظام + الأشعة)",
    loadingConversation: "جاري تحميل المحادثة…",
    helloSupport: "أهلاً بك — أنا هنا لدعمك بلغة بسيطة وواضحة.",
    imagingContext: "الردود تستخدم ملخص الأشعة كسياق مساعد (وليست تشخيصاً).",
    messagePlaceholder: "اكتب رسالتك للمساعد…",
    send: "إرسال",
    sending: "جارِ الإرسال…",
    progressHint: "الوهج يعني خطوة مكتملة · النبض يعني أن تجهيز 3D قيد التنفيذ.",
    noMilestones: "لا توجد مراحل بعد — سيضيف فريقك الطبي المراحل مع تقدم الحالة.",
    noInstructions: "لا توجد تعليمات مكتوبة حالياً — راجعها بعد زيارتك القادمة.",
    spiritualCard: "بطاقة روحانية",
    explanation: "شرح",
    hideExplanation: "إخفاء الشرح",
    reflection: "تأمل",
    successStories: "قصص نجاح",
    scrollStories: "اسحب أفقياً على الشاشات الصغيرة",
    fallbackStory: "قصتك القادمة قد تكون هنا.",
    motivationTip:
      "أنت لست وحدك. خطوات يومية صغيرة، راحة كافية، شرب الماء، وكتابة أسئلتك للطبيب تساعدك على تقليل القلق وزيادة الثقة.",
  },
} as const;

function authHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const t = localStorage.getItem("patientAccessToken") || localStorage.getItem("accessToken");
  return t ? { Authorization: `Bearer ${t}` } : {};
}

function apiErrorMessage(raw: unknown, fallback: string): string {
  if (!raw || typeof raw !== "object" || raw === null) return fallback;
  const o = raw as Record<string, unknown>;
  if (typeof o.message === "string" && o.message.trim()) return o.message;
  const d = o.detail;
  if (typeof d === "string" && d.trim()) return d;
  if (Array.isArray(d)) {
    const joined = d.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join("; ");
    if (joined.trim()) return joined;
  }
  return fallback;
}

function _check401(res: Response): boolean {
  if (res.status === 401) {
    forceLogoutAndRedirect("/login/patient");
    return true;
  }
  return false;
}

function buildCompanionSystemPrompt(radiologySummary: string, doctorName?: string): string {
  const ctx = radiologySummary.trim() || "(No imaging summary on file yet.)";
  const dr = doctorName || "their doctor";
  return (
    `You are a supportive clinical assistant for GidaAI. Use the following patient data: ${ctx}. ` +
    "Your tone is empathetic. Avoid jargon. If the patient asks for medical advice you aren't sure of, " +
    `tell them to wait for ${dr}'s review.`
  );
}

function parseDashboard(raw: unknown): PatientDashboardPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const motivation = o.motivation;
  if (typeof motivation !== "object" || motivation === null) return null;
  const mot = motivation as Record<string, unknown>;
  const storiesRaw = mot.success_stories;
  const stories = Array.isArray(storiesRaw)
    ? storiesRaw
        .map((s) => {
          if (!s || typeof s !== "object") return null;
          const x = s as Record<string, unknown>;
          return { patient: String(x.patient ?? ""), story: String(x.story ?? "") };
        })
        .filter(Boolean)
    : [];

  const milestonesRaw = o.progress_milestones;
  const milestones = Array.isArray(milestonesRaw)
    ? milestonesRaw
        .map((m) => {
          if (!m || typeof m !== "object") return null;
          const x = m as Record<string, unknown>;
          return { label: String(x.label ?? ""), date: String(x.date ?? ""), done: Boolean(x.done) };
        })
        .filter(Boolean)
    : [];

  const ts = String(o.three_d_status ?? "not_started");
  const three_d_status: PatientDashboardData["three_d_status"] =
    ts === "not_started" || ts === "in_progress" || ts === "completed" ? ts : "not_started";

  return {
    patient_name: String(o.patient_name ?? "Patient"),
    three_d_status,
    radiology_summary: String(o.radiology_summary ?? ""),
    doctor_instructions: Array.isArray(o.doctor_instructions) ? (o.doctor_instructions as unknown[]).map((x) => String(x)) : [],
    progress_milestones: milestones as PatientDashboardData["progress_milestones"],
    motivation: {
      verse: String(mot.verse ?? ""),
      verse_translation: String(mot.verse_translation ?? ""),
      hadith: String(mot.hadith ?? ""),
      success_stories: stories as PatientDashboardData["motivation"]["success_stories"],
    },
    case_public_id: o.case_public_id != null ? String(o.case_public_id) : null,
  };
}

function milestoneDotClass(
  m: PatientDashboardData["progress_milestones"][0],
  threeD: PatientDashboardData["three_d_status"],
): string {
  if (m.done) return `${styles.milestoneDot} ${styles.milestoneDotDone}`;
  const is3d = m.label.toLowerCase().includes("3d");
  if (is3d && threeD === "in_progress") return `${styles.milestoneDot} ${styles.milestoneDotPulse}`;
  return styles.milestoneDot;
}

function tabTitle(tab: TabKey): string {
  switch (tab) {
    case "companion":
      return "Clinical companion";
    case "reports":
      return "Medical reports";
    case "instructions":
      return "Team instructions";
    default:
      return "Portal";
  }
}

function threeDLabel(s: PatientDashboardData["three_d_status"]): string {
  if (s === "completed") return "3D · Completed";
  if (s === "in_progress") return "3D · In progress";
  return "3D · Not started";
}

function companionApiUrl(casePublicId: string | null): string {
  if (casePublicId) return `/medical/patient/cases/${encodeURIComponent(casePublicId)}/companion/`;
  return "/medical/patient/companion/";
}

/* ================================
   ICONS (inline SVG, ultra-thin)
   ================================ */
function IconSend({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
    </svg>
  );
}
/* ================================
   CHAT HISTORY (localStorage)
   ================================ */
type ChatHistoryItem = {
  id: string;
  title: string;
  messages: ChatRow[];
  createdAt: string;
  updatedAt: string;
  casePublicId: string | null;
};

function historyKey(caseId: string | null) {
  return `gida_chat_history_${caseId ?? "general"}`;
}

function getChatHistory(caseId: string | null): ChatHistoryItem[] {
  try {
    const raw = localStorage.getItem(historyKey(caseId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatHistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveChatHistory(caseId: string | null, items: ChatHistoryItem[]) {
  try { localStorage.setItem(historyKey(caseId), JSON.stringify(items)); } catch {}
}

function buildTitle(msgs: ChatRow[], lang: Lang): string {
  const first = msgs.find((m) => m.sender === "patient");
  const raw = first?.text?.trim() ?? "";
  const t = raw.length > 38 ? raw.slice(0, 38) + "…" : raw;
  if (!t) return lang === "en" ? "New Chat" : "محادثة جديدة";
  return t;
}

function todayLabel(d: string, lang: Lang): string {
  const date = new Date(d);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const isYesterday = new Date(now.getTime() - 86400000).toDateString() === date.toDateString();
  if (isToday) return lang === "en" ? "Today" : "اليوم";
  if (isYesterday) return lang === "en" ? "Yesterday" : "أمس";
  return date.toLocaleDateString(lang === "en" ? "en-US" : "ar-EG", { month: "short", day: "numeric" });
}

/* ================================
   3D STATUS BAR
   ================================ */
function ThreeDStatusBar({ casePublicId, lang }: { casePublicId: string; lang: Lang }) {
  const [status, setStatus] = useState<{
    stage: string;
    progress: number;
    modelsAvailable: boolean;
  } | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await patientApi.get3dStatus(casePublicId);
      setStatus({
        stage: d.stage,
        progress: d.progress,
        modelsAvailable: d.modelsAvailable,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load 3D status.");
    }
  }, [casePublicId]);

  useEffect(() => {
    load();
    // Poll every 15s while in progress
    const timer = setInterval(() => {
      setStatus((prev) => {
        if (prev && prev.stage.toLowerCase() !== "completed") {
          load();
        }
        return prev;
      });
    }, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const t3d = {
    en: {
      stage: "3D Stage",
      completed: "Completed",
      inProgress: "In Progress",
      notStarted: "Not Started",
      viewModel: "View 3D Model",
    },
    ar: {
      stage: "مرحلة 3D",
      completed: "مكتمل",
      inProgress: "قيد العمل",
      notStarted: "لم يبدأ",
      viewModel: "عرض النموذج ثلاثي الأبعاد",
    },
  }[lang];

  if (!status && !err) return null;
  if (err) return null; // Silently fail — status is non-critical

  const color = status!.progress >= 100 ? "#8ecfb4" : status!.progress > 0 ? "#c9c3b8" : "#484851";

  return (
    <div
      style={{
        borderBottom: "1px solid var(--border-light)",
        background: "var(--bg-card)",
        padding: "10px 16px",
        display: "flex",
        alignItems: "center",
        gap: 12,
        flexShrink: 0,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
            <path d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
          </svg>
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
            {t3d.stage}: {status!.stage}
          </span>
        </div>
        <div
          style={{
            height: 4,
            borderRadius: 2,
            background: "var(--bg-elevated)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${Math.max(4, status!.progress)}%`,
              background: color,
              borderRadius: 2,
              transition: "width 0.6s ease",
            }}
          />
        </div>
      </div>
      {status!.modelsAvailable && (
        <button
          type="button"
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: "#8ecfb4",
            border: "1px solid rgba(142,207,180,0.2)",
            borderRadius: 8,
            padding: "4px 10px",
            background: "transparent",
            cursor: "pointer",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          {t3d.viewModel}
        </button>
      )}
    </div>
  );
}

/* ================================
   COMPANION CHAT
   ================================ */
function PatientCompanionChat({
  casePublicId,
  radiologySummary,
  lang,
}: {
  casePublicId: string | null;
  radiologySummary: string;
  lang: Lang;
}) {
  const [messages, setMessages] = useState<ChatRow[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [boot, setBoot] = useState(true);
  const [err, setErr] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const nearBottom = useRef(true);

  /* ---- Chat History ---- */
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState<ChatHistoryItem[]>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load local history on mount / when casePublicId changes
  useEffect(() => {
    setHistoryItems(getChatHistory(casePublicId));
  }, [casePublicId]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (nearBottom.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const isNear = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    nearBottom.current = isNear;
    setShowScrollBtn(!isNear && messages.length > 0);
  }, [messages.length]);

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    nearBottom.current = true;
    setShowScrollBtn(false);
  }, []);

  const apiUrl = useMemo(() => companionApiUrl(casePublicId), [casePublicId]);
  const systemPrompt = useMemo(() => buildCompanionSystemPrompt(radiologySummary), [radiologySummary]);

  const load = useCallback(async () => {
    setErr("");
    const r = await fetch(apiUrl, { headers: { ...authHeaders() } });
    if (_check401(r)) return;
    const data = (await r.json().catch(() => null)) as unknown;
    if (!r.ok) {
      setErr(apiErrorMessage(data, "Could not load companion thread."));
      setMessages([]);
      return;
    }
    const rows = Array.isArray(data) ? data : [];
    setMessages(
      rows.map((row) => {
        const x = row as Record<string, unknown>;
        return { sender: String(x.sender ?? ""), text: String(x.text ?? ""), at: String(x.at ?? "") };
      }),
    );
  }, [apiUrl]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setBoot(true);
      try { await load(); } finally { if (!cancelled) setBoot(false); }
    })();
    return () => { cancelled = true; };
  }, [load]);

  async function send() {
    const t = text.trim();
    if (!t) return;

    // 1. Immediately clear input + optimistically add user message
    setText("");
    setErr("");
    setLoading(true);
    const localAt = new Date().toISOString();
    const localMsg: ChatRow = { sender: "patient", text: t, at: localAt };
    setMessages((prev) => [...prev, localMsg]);

    try {
      const r = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ text: t }),
      });
      if (_check401(r)) { setLoading(false); return; }
      const data = (await r.json().catch(() => null)) as Record<string, unknown> | null;
      if (!r.ok) {
        setErr(apiErrorMessage(data, lang === "en" ? "Send failed." : "فشل الإرسال."));
        return;
      }
      const newMsgs = data?.messages;
      if (Array.isArray(newMsgs)) {
        // Server returns the full thread; replace locally to stay in sync
        setMessages(
          newMsgs.map((row) => {
            const x = row as Record<string, unknown>;
            return { sender: String(x.sender ?? ""), text: String(x.text ?? ""), at: String(x.at ?? "") };
          }),
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function archiveCurrentThread() {
    if (messages.length === 0) return;
    const item: ChatHistoryItem = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title: buildTitle(messages, lang),
      messages: [...messages],
      createdAt: messages[0]?.at ?? new Date().toISOString(),
      updatedAt: messages[messages.length - 1]?.at ?? new Date().toISOString(),
      casePublicId,
    };
    const next = [item, ...getChatHistory(casePublicId)].slice(0, 50);
    saveChatHistory(casePublicId, next);
    setHistoryItems(next);
  }

  async function clearChat(archive = false) {
    if (archive) archiveCurrentThread();
    setClearing(true);
    setErr("");
    try {
      const r = await fetch(apiUrl, { method: "DELETE", headers: { ...authHeaders() } });
      if (_check401(r)) { setClearing(false); return; }
      const data = (await r.json().catch(() => null)) as Record<string, unknown> | null;
      if (!r.ok) { setErr(apiErrorMessage(data, "Failed to clear chat.")); return; }
      setMessages([]);
      setShowClearConfirm(false);
    } finally { setClearing(false); }
  }

  function loadHistoryItem(item: ChatHistoryItem) {
    setMessages(item.messages);
    setShowHistory(false);
    setErr("");
  }

  function deleteHistoryItem(id: string) {
    const next = historyItems.filter((h) => h.id !== id);
    saveChatHistory(casePublicId, next);
    setHistoryItems(next);
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  }

  function formatMessageDate(at: string): string {
    if (!at) return "";
    try {
      const date = new Date(at);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      if (diffMins < 1) return lang === "en" ? "Just now" : "الآن";
      if (diffMins < 60) return lang === "en" ? `${diffMins}m ago` : `منذ ${diffMins} دقيقة`;
      if (diffHours < 24) return lang === "en" ? `${diffHours}h ago` : `منذ ${diffHours} ساعة`;
      if (diffDays < 7) return lang === "en" ? `${diffDays}d ago` : `منذ ${diffDays} يوم`;
      return date.toLocaleDateString(lang === "en" ? "en-US" : "ar-EG", { month: "short", day: "numeric", year: "numeric" });
    } catch { return ""; }
  }

  return (
    <div className="flex h-full flex-col" style={{ minHeight: 0 }}>
      <div className={styles.chatHeader}>
        <div className={styles.chatHeaderLeft}>
          <button type="button" onClick={() => setShowHistory((s) => !s)} className={styles.chatHeaderActionBtn} title={lang === "en" ? "Chat history" : "History"}>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
          <div className={styles.chatHeaderStatusDot} />
          <span className={styles.chatHeaderTitle}>{COPY[lang].tabs.companion}</span>
          <span className={styles.chatHeaderStatus}>· {casePublicId ? "Active" : lang === "en" ? "General" : "عام"}</span>
        </div>
        <div className={styles.chatHeaderActions}>
          <button type="button" onClick={async () => { await clearChat(true); }} className={styles.chatHeaderActionBtn} title={lang === "en" ? "New chat" : "New chat"}>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
          <button type="button" onClick={() => setShowClearConfirm(true)} disabled={messages.length === 0} className={styles.chatHeaderActionBtn} title={lang === "en" ? "Clear chat" : "مسح المحادثة"}>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
          </button>
        </div>
      </div>

      {showClearConfirm && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-2xl border p-6" style={{ borderColor: 'var(--border-light)', background: 'var(--bg-card)', boxShadow: 'var(--shadow-lg)' }}>
            <h3 className="mb-2 text-lg font-semibold" style={{ color: 'var(--text-heading)' }}>
              {lang === "en" ? "Clear Chat History?" : "مسح سجل المحادثة؟"}
            </h3>
            <p className="mb-6 text-sm" style={{ color: 'var(--text-muted)' }}>
              {lang === "en" ? "This will permanently delete all messages in this conversation. This action cannot be undone." : "سيؤدي هذا إلى حذف جميع الرسائل في هذه المحادثة بشكل دائم. لا يمكن التراجع عن هذا الإجراء."}
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowClearConfirm(false)} disabled={clearing} className="flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all disabled:opacity-50" style={{ borderColor: 'var(--border-light)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                {lang === "en" ? "Cancel" : "إلغاء"}
              </button>
              <button type="button" onClick={() => clearChat()} disabled={clearing} className="flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all disabled:opacity-50" style={{ borderColor: 'rgba(220,38,38,0.20)', background: 'rgba(220,38,38,0.06)', color: 'var(--color-error)' }}>
                {clearing ? (lang === "en" ? "Clearing..." : "جاري المسح...") : lang === "en" ? "Clear All" : "مسح الكل"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- History Sidebar ---- */}
      {showHistory && (
        <div className={styles.chatHistoryOverlay} onClick={() => setShowHistory(false)} />
      )}
      <aside className={`${styles.chatHistorySidebar} ${showHistory ? styles.chatHistorySidebarOpen : ""}`} aria-hidden={!showHistory}>
        <div className={styles.chatHistoryHeader}>
          <span className={styles.chatHistoryHeaderTitle}>{lang === "en" ? "Chat History" : "Chat History"}</span>
          <button type="button" onClick={() => setShowHistory(false)} className={styles.chatHistoryCloseBtn} aria-label="Close">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className={styles.chatHistorySearchWrap}>
          <svg className={styles.chatHistorySearchIcon} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
          <input
            type="text"
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            placeholder={lang === "en" ? "Search chats..." : "Search chats..."}
            className={styles.chatHistorySearchInput}
          />
        </div>
        <div className={styles.chatHistoryList}>
          {historyItems.length === 0 && (
            <div className={styles.chatHistoryEmpty}>{lang === "en" ? "No history yet" : "No history yet"}</div>
          )}
          {historyItems
            .filter((h) => h.title.toLowerCase().includes(historySearch.toLowerCase()))
            .map((h) => (
              <div key={h.id} className={styles.chatHistoryItem} onClick={() => loadHistoryItem(h)}>
                <div className={styles.chatHistoryItemTop}>
                  <span className={styles.chatHistoryItemTitle}>{h.title}</span>
                  <button
                    type="button"
                    className={styles.chatHistoryItemDelete}
                    onClick={(e) => { e.stopPropagation(); deleteHistoryItem(h.id); }}
                    aria-label="Delete"
                  >
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                  </button>
                </div>
                <div className={styles.chatHistoryItemMeta}>
                  <span>{todayLabel(h.updatedAt, lang)}</span>
                  <span>·</span>
                  <span>{h.messages.length} {lang === "en" ? "messages" : "messages"}</span>
                </div>
              </div>
            ))}
        </div>
      </aside>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative flex-1 overflow-y-auto"
        style={{ minHeight: 0 }}
      >
        {err ? (
          <div className="flex items-center justify-center p-8">
            <div className="max-w-md rounded-xl p-4 text-sm" style={{ border: '1px solid var(--border-light)', backgroundColor: 'var(--bg-card)', color: 'var(--color-error)', fontSize: '14px' }}>{err}</div>
          </div>
        ) : null}
        <div className={styles.chatMessages}>
          {boot ? (
            <div className="flex items-center justify-center py-20">
              <div className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-muted)' }}>
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{COPY[lang].loadingConversation}</span>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className={styles.chatEmptyState}>
              <div className={styles.chatEmptyIcon}>G</div>
              <h3 className={styles.chatEmptyTitle}>{lang === "en" ? "How can I help?" : "كيف يمكنني مساعدتك؟"}</h3>
              <p className={styles.chatEmptySub}>{lang === "en" ? "Ask about your care, your records, or anything on your mind." : "اسأل عن رعايتك، سجلاتك، أو أي شيء يخطر ببالك."}</p>
            </div>
          ) : (
            <div>
              {messages.map((m, i) => {
                const prevMsg = i > 0 ? messages[i - 1] : null;
                const isPatient = m.sender === "patient";
                const showAvatar = !prevMsg || prevMsg.sender !== m.sender;
                const showDate = !prevMsg || new Date(m.at).toDateString() !== new Date(prevMsg.at).toDateString();
                const patientInitial = lang === "ar" ? "أ" : "P";
                return (
                  <div key={`${m.at}-${i}`}>
                    {showDate && (
                      <div className={styles.chatDateDivider}>
                        <div className={styles.chatDateDividerLine} />
                        <span className={styles.chatDateDividerText}>{new Date(m.at).toLocaleDateString(lang === "en" ? "en-US" : "ar-EG", { weekday: "long", month: "short", day: "numeric" })}</span>
                        <div className={styles.chatDateDividerLine} />
                      </div>
                    )}
                    <div className={`${styles.chatRow} ${isPatient ? styles.chatRowUser : styles.chatRowAi} ${styles.msgEnter}`}>
                      {showAvatar ? (
                        <div className={`${styles.chatMiniAvatar} ${isPatient ? styles.miniAvatarUser : styles.miniAvatarAi}`}>
                          {isPatient ? patientInitial : "G"}
                        </div>
                      ) : (<div className={styles.chatMiniAvatar} style={{ visibility: 'hidden' }} />)}
                      <div>
                        {showAvatar && (
                          <div className={styles.chatMetaRow}>
                            <span className={styles.chatMetaName}>{isPatient ? (lang === "en" ? "You" : "أنت") : (lang === "en" ? "Companion" : "المساعد")}</span>
                            <span className={styles.chatMetaTime}>{formatMessageDate(m.at)}</span>
                          </div>
                        )}
                        <div className={`${styles.chatBubble} ${isPatient ? styles.chatBubbleUser : styles.chatBubbleAi} ${styles.chatBubbleWithActions}`}>
                          {m.text}
                          <button
                            type="button"
                            className={styles.chatBubbleCopy}
                            onClick={() => copyToClipboard(m.text, `${m.at}-${i}`)}
                            aria-label="Copy"
                          >
                            {copiedId === `${m.at}-${i}` ? (
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                            ) : (
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5" /></svg>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* AI typing indicator */}
              {loading && messages.length > 0 && messages[messages.length - 1].sender === "patient" && (
                <div className={styles.chatTypingRow}>
                  <div className={`${styles.chatMiniAvatar} ${styles.miniAvatarAi}`}>G</div>
                  <div>
                    <div className={styles.chatMetaRow}>
                      <span className={styles.chatMetaName}>{lang === "en" ? "Companion" : "المساعد"}</span>
                    </div>
                    <div className={styles.chatTypingBubble}>
                      <span className={styles.chatTypingDot} />
                      <span className={styles.chatTypingDot} />
                      <span className={styles.chatTypingDot} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Scroll-to-bottom button */}
          {showScrollBtn && (
            <button
              type="button"
              onClick={scrollToBottom}
              className={styles.chatScrollToBottom}
              aria-label={lang === "en" ? "Scroll to bottom" : "الانتقال للأسفل"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
              <span>{lang === "en" ? "New message" : "رسالة جديدة"}</span>
            </button>
          )}
        </div>
      </div>

      <div className={styles.chatComposerClean}>
        <div className={styles.chatComposerBox}>
          <input
            className={styles.chatComposerInputClean}
            value={text}
            maxLength={10000}
            placeholder={COPY[lang].messagePlaceholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
          />
          <button type="button" className={styles.chatComposerSendClean} disabled={loading || !text.trim()} onClick={() => void send()}>
            {loading ? (
              <svg className="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : <IconSend className="h-3.5 w-3.5" />}
          </button>
        </div>
        <p className="mt-2.5 text-center" style={{ color: 'var(--text-muted)', fontSize: '10.5px', letterSpacing: '0.015em' }}>
          {lang === "en" ? "This is not a medical diagnosis." : "هذا ليس تشخيصاً طبياً."}
        </p>
      </div>
    </div>
  );
}

/* ================================
   DASHBOARD PAGE
   ================================ */
export default function PatientDashboardPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("companion");
  const [data, setData] = useState<PatientDashboardPayload | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError("");
      const token = typeof window !== "undefined" ? localStorage.getItem("patientAccessToken") || localStorage.getItem("accessToken") : null;
      if (!token) {
        setLoadError("Please sign in as a patient to load your console.");
        setData(null);
        setLoading(false);
        return;
      }
      try {
        const r = await fetch("/medical/patient/dashboard/", { headers: { ...authHeaders(), Accept: "application/json" } });
        if (_check401(r)) { if (!cancelled) setLoading(false); return; }
        const raw = await r.json().catch(() => null);
        if (!r.ok) {
          const msg = apiErrorMessage(raw, `Dashboard unavailable (${r.status}).`);
          if (!cancelled) { setLoadError(msg); setData(null); }
          return;
        }
        const parsed = parseDashboard(raw);
        if (!cancelled) {
          if (parsed) { setData(parsed); if (parsed.patient_name) localStorage.setItem("patientName", parsed.patient_name); }
          else { setLoadError("Unexpected dashboard response."); setData(null); }
        }
      } catch { if (!cancelled) setLoadError("Network error while loading dashboard."); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  const defaultVerse = "وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ";
  const verseDisplay = data?.motivation.verse?.trim() || defaultVerse;
  const verseRef = "Ash-Shuʿarā’ (The Poets) 26:80";

  const themeVars: CSSProperties | undefined =
    theme === "light"
      ? ({
          "--sidebar": "#f8fafc",
          "--main-bg": "#f8fafc",
          "--surface": "#ffffff",
          "--surface-deep": "#f1f5f9",
          "--panel-border": "rgba(15,23,42,0.08)",
          "--nav-active": "rgba(15,23,42,0.05)",
          "--accent-color": "#0d9488",
          "--accent-hover": "#0f766e",
          "--accent-muted": "rgba(13,148,136,0.10)",
          "--accent-glow": "rgba(13,148,136,0.06)",
          "--text-heading": "#0f172a",
          "--text-secondary": "#334155",
          "--text-tertiary": "#64748b",
          "--text-muted": "#94a3b8",
          "--border-primary": "rgba(15,23,42,0.12)",
          "--border-light": "rgba(15,23,42,0.08)",
          "--border-subtle": "rgba(15,23,42,0.05)",
          "--bg-card": "#ffffff",
          "--bg-elevated": "#f1f5f9",
          "--bg-hover": "#e2e8f0",
          "--bg-selected": "rgba(13,148,136,0.08)",
          "--bg-input": "#ffffff",
          "--bg-table": "#f8fafc",
          "--color-error": "#dc2626",
          "--color-success": "#059669",
          "--shadow-sm": "0 1px 2px rgba(15,23,42,0.06), inset 0 1px 0 rgba(255,255,255,1)",
          "--shadow-md": "0 8px 24px rgba(15,23,42,0.08)",
          "--shadow-lg": "0 16px 48px rgba(15,23,42,0.10)",
          "--shadow-card": "0 4px 20px rgba(15,23,42,0.06)",
          "--shadow-inset": "inset 0 1px 0 rgba(255,255,255,1)",
        } as CSSProperties)
      : undefined;

  const tabIcon = (key: TabKey) => {
    const cls = "h-[18px] w-[18px]";
    switch (key) {
      case "companion":
        return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg>;
      case "reports":
        return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>;
      case "instructions":
        return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V19.5a2.25 2.25 0 002.25 2.25h.75" /></svg>;
      default: return null;
    }
  };

  const tabs = [
    { key: "companion" as const, label: COPY[lang].tabs.companion },
    { key: "reports" as const, label: COPY[lang].tabs.reports },
    { key: "instructions" as const, label: COPY[lang].tabs.instructions },
  ];

  return (
    <main className={styles.mainShell} dir={lang === "ar" ? "rtl" : "ltr"} style={themeVars}>
      <a href="#page-content" className={styles.skipLink}>{lang === "en" ? "Skip to content" : "تخطى إلى المحتوى"}</a>
      <div className={styles.mainInner}>
        <header className={styles.glassHeader}>
          <div className={styles.logoWrapper}>
            <div className={styles.logoImg}>
              <Image src="/icon.svg" alt="GidaAI" width={48} height={48} className="h-7 w-7 object-contain" priority />
            </div>
            <div className={styles.headerBrand}>
              <div className={styles.brandLine}>
                <span className={styles.logoText}>GidaAI | {COPY[lang].patientPortal}</span>
                <span className={styles.headerSubtitle}>
                  {COPY[lang].welcome}{data?.patient_name ? `, ${data.patient_name}` : ""}
                </span>
              </div>
            </div>
          </div>
          <div className={styles.headerTools}>
            <button type="button" className={styles.toolChip} onClick={() => setLang((v) => (v === "en" ? "ar" : "en"))}>
              {lang === "en" ? "AR" : "EN"}
            </button>
            <button type="button" className={styles.toolChip} onClick={() => setTheme((v) => (v === "dark" ? "light" : "dark"))}>
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>
        </header>

        {loadError ? (
          <div className={styles.apiErrorBanner}>
            <span>{loadError}</span>
            <div className="flex flex-wrap items-center gap-2">
              {loadError.includes("sign in") ? (
                <Link href="/login/patient" className={styles.apiErrorRetry}>{COPY[lang].patientSignIn}</Link>
              ) : null}
              <button type="button" className={styles.apiErrorRetry} onClick={() => { window.location.reload(); }}>{COPY[lang].retry}</button>
            </div>
          </div>
        ) : null}

        <div className={styles.layoutRow}>
          <nav className={styles.sider} aria-label="Portal navigation">
            <div className={styles.sideBrand}>
              <div className={styles.sideBrandMark}>
                <Image src="/palestine-console-mark.svg" alt="" width={36} height={44} unoptimized />
              </div>
              <div className={styles.sideBrandText}>
                <span className={styles.sideBrandTitle}>{COPY[lang].patientPortal}</span>
                <span className={styles.sideBrandSub}>GidaAI · Console</span>
              </div>
            </div>
            <div className={styles.agentScopedSection}>
              <div className={styles.currentAgent}>
                <p className={styles.currentAgentLabel}>{COPY[lang].yourCareContext}</p>
                <p className={styles.currentAgentValue}>
                  {data ? data.patient_name : loading ? COPY[lang].loading : COPY[lang].signInToLoad}
                </p>
              </div>
              <div className={`${styles.menuGroup} ${styles.menuGroupPrimary}`}>
                <p className={styles.menuGroupTitle}>Portal</p>
                <div>
                  {tabs.map((t) => (
                    <button key={t.key} type="button" onClick={() => setActiveTab(t.key)} className={`${styles.navItem} ${activeTab === t.key ? styles.navItemActive : ""}`}>
                      <span className={`${styles.navIcon} ${t.key === "companion" ? styles.navIconAi : ""}`}>{tabIcon(t.key)}</span>
                      <span className={styles.navLabel}>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </nav>

          <section id="page-content" className={styles.pageContainer}>
            <div className={`${styles.panelToolbar} shrink-0 overflow-x-auto lg:hidden`}>
              <div className="flex min-w-0 gap-1 pr-1">
                {tabs.map((t) => (
                  <button key={t.key} type="button" onClick={() => setActiveTab(t.key)} className={`${styles.navItem} shrink-0 ${activeTab === t.key ? styles.navItemActive : ""}`} style={{ margin: "2px 0" }}>
                    <span className={`${styles.navIcon} ${t.key === "companion" ? styles.navIconAi : ""}`}>{tabIcon(t.key)}</span>
                    <span className={styles.navLabel}>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.pageContent}>
              {activeTab === "companion" && !loading && !(loadError && loadError.toLowerCase().includes("sign in")) ? (
                <div className="flex h-full flex-col" style={{ minHeight: 0 }}>
                  {data?.case_public_id && (
                    <ThreeDStatusBar casePublicId={data.case_public_id} lang={lang} />
                  )}
                  <PatientCompanionChat key={data?.case_public_id ?? "general"} casePublicId={data?.case_public_id ?? null} radiologySummary={data?.radiology_summary ?? ""} lang={lang} />
                </div>
              ) : null}
              {activeTab === "companion" && loading ? (
                <div className={styles.panelBody}>
                  <div className={styles.panelBodyScroll}>
                    <p className={styles.consoleMuted}>{COPY[lang].loading}</p>
                  </div>
                </div>
              ) : null}

              {activeTab === "reports" && data && (
                <div className={styles.panelBody}>
                  <div className={styles.panelBodyScroll}>
                    <div className="space-y-6">
                      {null /* Radiology Report */}
                      <div className="rounded-2xl border p-5" style={{ borderColor: 'rgba(255,255,255,0.06)', background: '#0a0a0a' }}>
                        <div className="mb-3 flex items-center gap-2">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c4a882" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>
                          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#c4a882' }}>Radiology / Imaging</span>
                        </div>
                        {data.radiology_summary ? (
                          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{data.radiology_summary}</p>
                        ) : (
                          <p className="text-sm italic" style={{ color: 'var(--text-muted)' }}>No radiology summary available.</p>
                        )}
                      </div>

                      {null /* Doctor Context */}
                      <div className="rounded-2xl border p-5" style={{ borderColor: 'rgba(255,255,255,0.06)', background: '#0a0a0a' }}>
                        <div className="mb-3 flex items-center gap-2">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c4a882" strokeWidth="1.5"><path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg>
                          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#c4a882' }}>Care Team</span>
                        </div>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {data.doctor_name ? `Your doctor: ${data.doctor_name}` : "Your care team will update this section."}
                        </p>
                      </div>

                      {null /* Status */}
                      <div className="rounded-2xl border p-5" style={{ borderColor: 'rgba(255,255,255,0.06)', background: '#0a0a0a' }}>
                        <div className="mb-3 flex items-center gap-2">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c4a882" strokeWidth="1.5"><path d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#c4a882' }}>3D Reconstruction</span>
                        </div>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {data.three_d_status === "completed" ? "Your 3D model is ready and has been reviewed by your care team." : data.three_d_status === "in_progress" ? "Your 3D reconstruction is currently being processed." : "3D reconstruction has not been started yet."}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "instructions" && data && (
                <div className={styles.panelBody}>
                  <div className={styles.panelBodyScroll}>
                    {data.doctor_instructions.length === 0 ? (
                      <p className={styles.consoleMuted}>{COPY[lang].noInstructions}</p>
                    ) : (
                      <div className="space-y-3">
                        {data.doctor_instructions.map((line, i) => (
                          <div key={`${i}-${line.slice(0, 24)}`} className={styles.instructionCard}>
                            <div className={`${styles.instructionNumber} ${i === 0 ? styles.instructionNumberActive : ""}`}>{i + 1}</div>
                            <p className="flex-1 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)', fontSize: '13.5px' }}>{line}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(activeTab === "reports" || activeTab === "instructions") && !data && !loading ? (
                <div className={styles.panelBody}>
                  <div className={styles.panelBodyScroll}>
                    <p className={styles.consoleMuted}>Load the dashboard to see this section.</p>
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
