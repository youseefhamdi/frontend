"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import styles from "./doctor-portal.module.css";
import { doctorApi } from "@/lib/doctor-api";
import { getDoctorApiBase } from "@/lib/api-base";

import type { PatientRecord, ChatMessage, DocChatHistoryItem } from "./components/types";
import { rowToPatient, rowToChatMessage, completenessScore } from "./components/utils";

import OverviewPanel from "./components/OverviewPanel";
import PatientsPanel from "./components/PatientsPanel";
import TasksPanel from "./components/TasksPanel";
import ChatMessages from "./components/ChatMessages";
import { V0ChatComposer } from "@/components/ui/v0-chat-composer";

type TabKey = "companion" | "patients" | "tasks" | "overview";
type Lang = "en" | "ar";
type FileType = "reports" | "radiology" | "protocol" | "genetics";

const COPY = {
  en: {
    doctorPortal: "Doctor Portal",
    tabs: { companion: "AI Companion", patients: "Patients", tasks: "3D Tasks", overview: "Overview" },
    yourPatients: "Your patients",
    selectPatient: "Select a patient",
    noPatient: "No patient selected",
    helloSupport: "Hello — I'm your clinical AI assistant.",
    helloWithPatient: "I'm ready to assist with",
    askPlaceholder: "Ask about the patient...",
    send: "Send",
    sending: "Sending...",
    active: "Active",
    archived: "Archived",
    addPatient: "Add Patient",
    logout: "Logout",
    loading: "Loading...",
    retry: "Retry",
    signIn: "Sign in",
    contextTitle: "Patient Context",
    demographics: "Demographics",
    files: "Clinical Files",
    actions: "Actions",
    start3d: "Start 3D",
    editCase: "Edit Case",
    archiveCase: "Archive",
    completeness: "Completeness",
    notMedical: "This is clinical decision support, not a diagnosis.",
    filePreview: "File Preview",
    summary: "Summary",
    download: "Download",
    close: "Close",
    noPreview: "No preview available for this file.",
    newChat: "New Chat",
    chatHistory: "History",
    historyEmpty: "No saved conversations",
  },
  ar: {
    doctorPortal: "بوابة الطبيب",
    tabs: { companion: "المساعد الذكي", patients: "المرضى", tasks: "مهام 3D", overview: "نظرة عامة" },
    yourPatients: "مرضاك",
    selectPatient: "اختر مريض",
    noPatient: "لم يتم اختيار مريض",
    helloSupport: "أهلاً — أنا مساعدك الطبي الذكي.",
    helloWithPatient: "جاهز للمساعدة مع",
    askPlaceholder: "اسأل عن المريض...",
    send: "إرسال",
    sending: "جارِ الإرسال...",
    active: "نشط",
    archived: "مؤرشف",
    addPatient: "إضافة مريض",
    logout: "تسجيل الخروج",
    loading: "جاري التحميل...",
    retry: "إعادة المحاولة",
    signIn: "تسجيل الدخول",
    contextTitle: "سياق المريض",
    demographics: "البيانات الديموغرافية",
    files: "الملفات الطبية",
    actions: "الإجراءات",
    start3d: "بدء 3D",
    editCase: "تعديل الحالة",
    archiveCase: "أرشفة",
    completeness: "الاكتمال",
    notMedical: "هذا دعم قرارات سريرية، وليس تشخيصاً.",
    filePreview: "معاينة الملف",
    summary: "الملخص",
    download: "تحميل",
    close: "إغلاق",
    noPreview: "لا توجد معاينة متاحة لهذا الملف.",
    newChat: "محادثة جديدة",
    chatHistory: "السجل",
    historyEmpty: "لا توجد محادثات محفوظة",
  },
} as const;

function extractReplyText(res: unknown, fallback: string): string {
  if (!res || typeof res !== "object") return fallback;
  const o = res as Record<string, unknown>;
  if (typeof o.response === "string" && o.response.trim()) return o.response.trim();
  if (typeof o.text === "string" && o.text.trim()) return o.text.trim();
  if (typeof o.content === "string" && o.content.trim()) return o.content.trim();
  if (typeof o.message === "string" && o.message.trim()) return o.message.trim();
  const msgs = o.messages;
  if (Array.isArray(msgs) && msgs.length > 0) {
    const last = msgs[msgs.length - 1];
    if (last && typeof last === "object" && "text" in last) return String(last.text).trim();
    if (last && typeof last === "object" && "content" in last) return String(last.content).trim();
    return String(last).trim();
  }
  return JSON.stringify(res);
}

function getSmartQuestions(p: PatientRecord | undefined, lang: Lang): string[] {
  if (!p) return [];
  const qs: string[] = [];
  qs.push(lang === "en" ? "Summarize clinical data" : "ملخص البيانات السريرية");
  qs.push(lang === "en" ? "What are the surgical risks?" : "ما هي مخاطر الجراحة؟");
  if (p.radiologyFileUrl || (p.clinical?.radiologySummary || "").trim()) {
    qs.push(lang === "en" ? "Summarize imaging findings" : "ملخص نتائج الأشعة");
  }
  if (p.reportsFileUrl || (p.clinical?.reportsSummary || "").trim()) {
    qs.push(lang === "en" ? "Review lab reports" : "مراجعة تقارير المختبر");
  }
  if (completenessScore(p) < 100) {
    qs.push(lang === "en" ? "What's missing from this case?" : "ما هو الناقص في هذه الحالة؟");
  }
  if (p.protocolFileUrl || (p.clinical?.protocolSummary || "").trim()) {
    qs.push(lang === "en" ? "Explain the treatment protocol" : "شرح بروتوكول العلاج");
  }
  if ((p.radiologyFileUrl || (p.clinical?.radiologySummary || "").trim()) && p.threeDStatus === "not_started") {
    qs.push(lang === "en" ? "Start 3D reconstruction" : "بدء التصنيع ثلاثي الأبعاد");
  }
  return qs.slice(0, 5);
}

export default function DoctorPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("companion");
  const [lang, setLang] = useState<Lang>("en");
  const [name, setName] = useState("Doctor");
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [chatText, setChatText] = useState("");
  const [chatByPatient, setChatByPatient] = useState<Record<string, ChatMessage[]>>({});
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [previewFile, setPreviewFile] = useState<{ type: FileType; label: string } | null>(null);
  const [chatHistory, setChatHistory] = useState<DocChatHistoryItem[]>([]);
  const [historyPanelOpen, setHistoryPanelOpen] = useState(false);

  const t = COPY[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);
  const smartQs = getSmartQuestions(selectedPatient, lang);

  const refreshPatients = useCallback(async () => {
    try {
      const rows = await doctorApi.listPatients();
      const list = (rows as unknown[]).map((r) => rowToPatient(r as Record<string, unknown>)).filter((p) => p.id);
      setPatients(list);
      setSelectedPatientId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        return list[0]?.id || "";
      });
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed");
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("doctorName");
    if (saved) setName(saved);
    const token = localStorage.getItem("accessToken");
    if (!token) { router.replace("/auth/doctor/login"); return; }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const profileRes = await fetch(`${getDoctorApiBase()}/auth/doctor/profile/`, { headers: { Authorization: `Bearer ${token}` } });
        if (profileRes.ok) {
          const profile = await profileRes.json().catch(() => ({}));
          if (profile.profileComplete === false) { router.replace("/auth/doctor/profile-completion"); return; }
        }
      } catch { /* ignore */ }
      try { await refreshPatients(); } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "API error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [refreshPatients, router]);

  useEffect(() => {
    if (!selectedPatientId) return;
    let cancelled = false;
    (async () => {
      try {
        const rows = await doctorApi.listChat(selectedPatientId);
        const msgs = (rows as unknown[]).map((r) => rowToChatMessage(r as Record<string, unknown>));
        if (!cancelled) setChatByPatient((prev) => ({ ...prev, [selectedPatientId]: msgs }));
      } catch (e) { console.error("chat load failed", e); }
    })();
    return () => { cancelled = true; };
  }, [selectedPatientId]);

  // Close dropdown on click outside
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdownOpen(false);
    }
    if (dropdownOpen) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropdownOpen]);

  // Keyboard shortcuts for tabs
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) return;
      const map: Record<string, TabKey> = { "1": "companion", "2": "patients", "3": "tasks", "4": "overview" };
      const tab = map[e.key];
      if (tab) { e.preventDefault(); setActiveTab(tab); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatByPatient, selectedPatientId, sending]);

  async function handleSend(textOverride?: string) {
    const text = (textOverride || chatText).trim();
    if (!text || !selectedPatientId || sending) return;
    setChatText("");
    setSending(true);
    setErr("");
    const localAt = new Date().toISOString();
    setChatByPatient((prev) => ({ ...prev, [selectedPatientId]: [...(prev[selectedPatientId] || []), { sender: "doctor", text, at: localAt }] }));
    try {
      const res = await doctorApi.postChat(selectedPatientId, text);
      const txt = extractReplyText(res, text);
      setChatByPatient((prev) => ({ ...prev, [selectedPatientId]: [...(prev[selectedPatientId] || []), { sender: "agent", text: txt, at: new Date().toISOString() }] }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  function startNewChat() {
    if (!selectedPatientId) return;
    const currentMsgs = chatByPatient[selectedPatientId] || [];
    if (currentMsgs.length > 0) {
      const firstMsg = currentMsgs[0].text;
      const title = firstMsg.length > 30 ? firstMsg.slice(0, 30) + "..." : firstMsg;
      const historyItem: DocChatHistoryItem = {
        id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: title || (lang === "en" ? "Untitled" : "بدون عنوان"),
        messages: [...currentMsgs],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        patientId: selectedPatientId,
        patientName: selectedPatient?.fullName || "",
      };
      setChatHistory((prev) => [historyItem, ...prev].slice(0, 50));
    }
    setChatByPatient((prev) => ({ ...prev, [selectedPatientId]: [] }));
    setErr("");
    setHistoryPanelOpen(false);
  }

  function loadHistoryChat(item: DocChatHistoryItem) {
    if (!item?.messages) return;
    setChatByPatient((prev) => ({ ...prev, [item.patientId]: [...item.messages] }));
    if (item.patientId !== selectedPatientId) {
      setSelectedPatientId(item.patientId);
    }
    setHistoryPanelOpen(false);
  }

  function deleteHistoryItem(id: string) {
    setChatHistory((prev) => prev.filter((h) => h.id !== id));
  }

  async function handleArchiveToggle(id: string, status: "active" | "passive") {
    try {
      await doctorApi.patchPatient(id, { status });
      await refreshPatients();
    } catch (e) {
      console.error("archive toggle failed", e);
      alert(e instanceof Error ? e.message : "Failed to update patient status");
    }
  }

  const handleLogout = useCallback(() => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("doctorName");
    router.replace("/auth/doctor/login");
  }, [router]);

  function formatDate(at: string): string {
    if (!at) return "";
    try {
      const date = new Date(at);
      const now = new Date();
      const diffMins = Math.floor((now.getTime() - date.getTime()) / 60000);
      if (diffMins < 1) return lang === "en" ? "Just now" : "الآن";
      if (diffMins < 60) return lang === "en" ? diffMins + "m" : diffMins + " د";
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return lang === "en" ? diffHours + "h" : diffHours + " س";
      return date.toLocaleDateString(lang === "en" ? "en-US" : "ar-EG", { month: "short", day: "numeric" });
    } catch { return ""; }
  }

  function getFileInfo(type: FileType) {
    if (!selectedPatient) return { present: false, url: null as string | null, summary: "" };
    switch (type) {
      case "reports": return { present: !!(selectedPatient.reportsFileUrl || selectedPatient.clinical?.reportsSummary), url: selectedPatient.reportsFileUrl || null, summary: selectedPatient.clinical?.reportsSummary || "" };
      case "radiology": return { present: !!(selectedPatient.radiologyFileUrl || selectedPatient.clinical?.radiologySummary), url: selectedPatient.radiologyFileUrl || null, summary: selectedPatient.clinical?.radiologySummary || "" };
      case "protocol": return { present: !!(selectedPatient.protocolFileUrl || selectedPatient.clinical?.protocolSummary), url: selectedPatient.protocolFileUrl || null, summary: selectedPatient.clinical?.protocolSummary || "" };
      case "genetics": return { present: !!(selectedPatient.geneticsFileUrl || selectedPatient.clinical?.geneticsSummary), url: selectedPatient.geneticsFileUrl || null, summary: selectedPatient.clinical?.geneticsSummary || "" };
    }
  }

  const tabIcon = (key: TabKey) => {
    const cls = "h-[18px] w-[18px]";
    switch (key) {
      case "companion": return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
        </svg>
      );
      case "patients": return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
      );
      case "tasks": return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
        </svg>
      );
      case "overview": return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
        </svg>
      );
    }
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: "companion", label: t.tabs.companion },
    { key: "patients", label: t.tabs.patients },
    { key: "tasks", label: t.tabs.tasks },
    { key: "overview", label: t.tabs.overview },
  ];

  const msgs = selectedPatientId ? chatByPatient[selectedPatientId] || [] : [];

  return (
    <main className={styles.mainShell} dir={dir}>
      <div className={styles.mainInner}>
        {/* ---- Glass Header ---- */}
        <header className={styles.glassHeader}>
          <div className={styles.logoWrapper}>
            <div className={styles.logoImg}>
              <Image src="/icon.svg" alt="GidaAI" width={48} height={48} className="h-7 w-7 object-contain" priority />
            </div>
            <div className={styles.headerBrand}>
              <div className={styles.brandLine}>
                <span className={styles.logoText}>GidaAI | {t.doctorPortal}</span>
                <span className={styles.headerSubtitle}>{name}</span>
              </div>
            </div>
          </div>
          <div className={styles.headerTools}>
            <button type="button" className={styles.toolChip} onClick={() => setLang((v) => (v === "en" ? "ar" : "en"))}>
              {lang === "en" ? "AR" : "EN"}
            </button>
            <button type="button" className={styles.toolChip} onClick={handleLogout}>
              {t.logout}
            </button>
          </div>
        </header>

        {/* ---- Layout ---- */}
        <div className={styles.layoutRow}>
          {/* Sidebar */}
          <nav className={styles.sider} aria-label="Doctor navigation">
            <div className={styles.sideBrand}>
              <div className={styles.sideBrandMark}>G</div>
              <div className={styles.sideBrandText}>
                <span className={styles.sideBrandTitle}>{t.doctorPortal}</span>
                <span className={styles.sideBrandSub}>GidaAI · Console</span>
              </div>
            </div>

            <div className={styles.agentScopedSection}>
              <div className={styles.currentAgent}>
                <p className={styles.currentAgentLabel}>{t.yourPatients}</p>
                <p className={styles.currentAgentValue}>{patients.length} {lang === "en" ? "patients" : "مريض"}</p>
              </div>

              <div className={`${styles.menuGroup} ${styles.menuGroupPrimary}`}>
                <p className={styles.menuGroupTitle}>{lang === "en" ? "Portal" : "البوابة"}</p>
                <div>
                  {tabs.map((tab) => (
                    <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={`${styles.navItem} ${activeTab === tab.key ? styles.navItemActive : ""}`}>
                      <span className={`${styles.navIcon} ${tab.key === "companion" ? styles.navIconAi : ""}`}>{tabIcon(tab.key)}</span>
                      <span className={styles.navLabel}>{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className={`${styles.menuGroup} ${styles.menuGroupPrimary}`}>
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/doctor/patient/new")}
                  className={styles.patientListItem}
                  style={{ color: "var(--accent-color)", border: "1px dashed var(--border-light)", borderRadius: 12 }}
                >
                  <span style={{ fontSize: 14 }}>+</span>
                  <span className={styles.patientListName}>{t.addPatient}</span>
                </button>
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <section className={styles.pageContainer}>
            <div className={`${styles.panelToolbar} shrink-0 overflow-x-auto lg:hidden`}>
              <div className="flex min-w-0 gap-1 pr-1">
                {tabs.map((tab) => (
                  <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={`${styles.navItem} shrink-0 ${activeTab === tab.key ? styles.navItemActive : ""}`} style={{ margin: "2px 0" }}>
                    <span className={`${styles.navIcon} ${tab.key === "companion" ? styles.navIconAi : ""}`}>{tabIcon(tab.key)}</span>
                    <span className={styles.navLabel}>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.pageContent}>
              {/* === COMPANION TAB (DEFAULT) === */}
              {activeTab === "companion" && (
                <div className="flex h-full flex-col" style={{ minHeight: 0 }}>
                  {/* Chat Header with Patient Dropdown */}
                  <div className={styles.chatHeader}>
                    <div className={styles.chatHeaderLeft}>
                      <div className={styles.chatHeaderStatusDot} />
                      {/* Patient Dropdown */}
                      <div ref={dropdownRef} style={{ position: "relative" }}>
                        <button
                          type="button"
                          onClick={() => setDropdownOpen((v) => !v)}
                          style={{
                            display: "flex", alignItems: "center", gap: 8,
                            padding: "6px 12px", borderRadius: 12,
                            background: "var(--bg-card)", border: "1px solid var(--border-light)",
                            color: "var(--text-heading)", fontSize: 13, fontWeight: 600,
                            cursor: "pointer", transition: "all 0.2s",
                            minWidth: 180,
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.borderColor = "rgba(201,195,184,0.12)"}
                          onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border-light)"}
                        >
                          <span className={styles.chatHeaderTitle}>{t.tabs.companion}</span>
                          <span style={{ width: 1, height: 14, background: "var(--border-light)", display: "inline-block" }} />
                          {selectedPatient ? (
                            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span style={{
                                width: 6, height: 6, borderRadius: "50%",
                                background: selectedPatient.status === "active" ? "#8ecfb4" : "var(--text-muted)",
                                display: "inline-block",
                              }} />
                              <span>{selectedPatient.fullName}</span>
                            </span>
                          ) : (
                            <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>{t.selectPatient}</span>
                          )}
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth={2} style={{ marginLeft: "auto", transform: dropdownOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }}><path d="M6 9l6 6 6-6" /></svg>
                        </button>

                        {dropdownOpen && (
                          <div className={styles.fadeInUp} style={{
                            position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 50,
                            minWidth: 280, maxHeight: 340, overflowY: "auto",
                            background: "var(--bg-card)", border: "1px solid var(--border-light)",
                            borderRadius: 16, boxShadow: "var(--shadow-lg)",
                            padding: "6px",
                          }}>
                            {patients.length === 0 && (
                              <div style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-muted)" }}>
                                {loading ? t.loading : t.noPatient}
                              </div>
                            )}
                            <div className={styles.stagger}>
                              {patients.map((p) => {
                                const score = completenessScore(p);
                                const isActive = p.id === selectedPatientId;
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => { setSelectedPatientId(p.id); setDropdownOpen(false); }}
                                    style={{
                                      display: "flex", alignItems: "center", gap: 10,
                                      width: "100%", padding: "8px 10px", borderRadius: 12,
                                      background: isActive ? "rgba(201,195,184,0.06)" : "transparent",
                                      border: "none", cursor: "pointer", textAlign: "left",
                                      transition: "background 0.15s",
                                    }}
                                    onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = "var(--bg-hover)"; }}
                                    onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
                                  >
                                    <div style={{
                                      width: 28, height: 28, borderRadius: "50%",
                                      background: "var(--bg-elevated)", border: "1px solid var(--border-light)",
                                      display: "flex", alignItems: "center", justifyContent: "center",
                                      fontSize: 11, fontWeight: 700, color: "var(--accent-color)", flexShrink: 0,
                                    }}>
                                      {p.fullName.charAt(0)}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-heading)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.fullName}</div>
                                      <div style={{ fontSize: 10, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6, marginTop: 1 }}>
                                        <span>{p.age ?? "?"}y</span>
                                        <span>{p.status === "active" ? t.active : t.archived}</span>
                                        <span style={{ marginLeft: "auto", fontWeight: 700, color: score >= 80 ? "#a8c5b8" : score >= 50 ? "#c9c3b8" : "#d4a5a0" }}>{score}%</span>
                                      </div>
                                    </div>
                                    {isActive && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-color)" strokeWidth={2.5}><polyline points="20 6 9 17 4 12"/></svg>}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <button
                        type="button"
                        title={t.newChat}
                        onClick={startNewChat}
                        className={styles.chatHeaderActionBtn}
                        style={{ borderRadius: 10 }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 5v14M5 12h14" /></svg>
                      </button>
                      <button
                        type="button"
                        title={t.chatHistory}
                        onClick={() => setHistoryPanelOpen((v) => !v)}
                        className={styles.chatHeaderActionBtn}
                        style={{ borderRadius: 10, ...(historyPanelOpen ? { background: "rgba(200,169,110,0.08)", color: "var(--gold-300)" } : {}) }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 8v4l3 3M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      </button>
                    </div>
                  </div>

                  {/* Chat History Panel — slides in from the right */}
                  {historyPanelOpen && (
                    <div className={styles.historyDrawer}>
                      <div className={styles.historyDrawerHeader}>
                        <span className={styles.historyDrawerTitle}>{t.chatHistory}</span>
                        <button
                          type="button"
                          className={styles.chatHeaderActionBtn}
                          onClick={() => setHistoryPanelOpen(false)}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                      <div className={styles.historyDrawerBody}>
                        {chatHistory.length === 0 ? (
                          <div className={styles.historyEmpty}>{t.historyEmpty}</div>
                        ) : (
                          <div className={styles.stagger}>
                            {chatHistory.map((item) => (
                              <div
                                key={item.id}
                                className={styles.historyItem}
                                onClick={() => loadHistoryChat(item)}
                              >
                                <span className={styles.historyItemTitle}>{item.title}</span>
                                <span className={styles.historyItemMeta}>
                                  <span>{item.messages.length} {lang === "en" ? "msgs" : "رسالة"}</span>
                                  <span>·</span>
                                  <span>{formatDate(item.updatedAt)}</span>
                                </span>
                                <button
                                  type="button"
                                  className={styles.historyItemDelete}
                                  onClick={(e) => { e.stopPropagation(); deleteHistoryItem(item.id); }}
                                  title={lang === "en" ? "Delete" : "حذف"}
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M18 6L6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <ChatMessages msgs={msgs} sending={sending} selectedPatient={selectedPatient} formatDate={formatDate} lang={lang} t={t} err={err} />

                  <V0ChatComposer
                    value={chatText}
                    onChange={setChatText}
                    onSend={handleSend}
                    placeholder={selectedPatient ? t.askPlaceholder : t.noPatient}
                    disabled={!selectedPatient}
                    sending={sending}
                    smartQuestions={smartQs}
                    lang={lang}
                  />
                </div>
              )}

              {/* === PATIENTS TAB === */}
              {activeTab === "patients" && (
                <div className={styles.panelBody}>
                  <div className={styles.panelBodyScroll} style={{ padding: 0 }}>
                    {patients.length === 0 ? (
                      <div className={styles.heroEmptyBox}>
                        <p className={styles.consoleMuted}>{loading ? t.loading : lang === "en" ? "No patients yet." : "لا يوجد مرضى بعد."}</p>
                      </div>
                    ) : (
                      <PatientsPanel
                        patients={patients}
                        onSelectPatient={(id) => { setSelectedPatientId(id); setActiveTab("companion"); }}
                        onArchiveToggle={handleArchiveToggle}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* === TASKS TAB === */}
              {activeTab === "tasks" && (
                <div className={styles.panelBody}>
                  <div className={styles.panelBodyScroll} style={{ padding: 0, height: "100%" }}>
                    <TasksPanel
                      patients={patients}
                      onSelectPatient={(id) => { setSelectedPatientId(id); setActiveTab("companion"); }}
                    />
                  </div>
                </div>
              )}

              {/* === OVERVIEW TAB === */}
              {activeTab === "overview" && (
                <div className={styles.panelBody}>
                  <div className={styles.panelBodyScroll} style={{ padding: 0 }}>
                    <OverviewPanel
                      patients={patients}
                      onSelectPatient={(id) => { setSelectedPatientId(id); setActiveTab("companion"); }}
                      onChangeTab={(tab) => setActiveTab(tab)}
                      onAddPatient={() => router.push("/dashboard/doctor/patient/new")}
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

        </div>
      </div>

      {/* File Preview Modal */}
      {previewFile && selectedPatient && (
        <div className={styles.modalOverlay} onClick={() => setPreviewFile(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span className={styles.modalTitle}>{t.filePreview}: {previewFile.label}</span>
              <button className={styles.modalClose} onClick={() => setPreviewFile(null)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <div className={styles.modalBody}>
              {(() => {
                const info = getFileInfo(previewFile.type);
                return (
                  <div>
                    <div className={styles.modalRow}>
                      <span className={styles.modalLabel}>{lang === "en" ? "Status" : "الحالة"}</span>
                      <span className={styles.modalValue} style={{ color: info.present ? "#a8c5b8" : "var(--text-muted)" }}>
                        {info.present ? (lang === "en" ? "Available" : "متوفر") : (lang === "en" ? "Not uploaded" : "غير مرفوع")}
                      </span>
                    </div>
                    {info.url && (
                      <div className={styles.modalRow}>
                        <span className={styles.modalLabel}>{lang === "en" ? "File URL" : "رابط الملف"}</span>
                        <span className={styles.modalValue} style={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{info.url}</span>
                      </div>
                    )}
                    <div className={styles.modalRow}>
                      <span className={styles.modalLabel}>{lang === "en" ? "Patient" : "المريض"}</span>
                      <span className={styles.modalValue}>{selectedPatient.fullName}</span>
                    </div>
                    {info.summary ? (
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 16, marginBottom: 8 }}>{t.summary}</div>
                        <div className={styles.modalSummary}>{info.summary}</div>
                      </div>
                    ) : (
                      <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text-muted)", fontSize: 13 }}>{t.noPreview}</div>
                    )}
                  </div>
                );
              })()}
            </div>
            <div className={styles.modalActions}>
              {(() => {
                const info = getFileInfo(previewFile.type);
                return (
                  <>
                    {info.url ? (
                      <a href={info.url} target="_blank" rel="noopener noreferrer" className={styles.modalBtnPrimary}>
                        {t.download}
                      </a>
                    ) : (
                      <button className={styles.modalBtnPrimary} onClick={() => router.push("/dashboard/doctor/patient/" + selectedPatient.id)}>
                        {t.editCase}
                      </button>
                    )}
                    <button className={styles.modalBtnSecondary} onClick={() => setPreviewFile(null)}>{t.close}</button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
