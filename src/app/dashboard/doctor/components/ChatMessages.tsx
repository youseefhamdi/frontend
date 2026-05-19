"use client";

import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, Stethoscope, User, AlertCircle, ChevronDown, RefreshCw, ThumbsUp, ThumbsDown, Share2 } from "lucide-react";
import type { ChatMessage, PatientRecord } from "./types";
import styles from "../doctor-portal.module.css";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
type Lang = "en" | "ar";

interface ChatMessagesProps {
  msgs: ChatMessage[];
  sending: boolean;
  selectedPatient: PatientRecord | undefined;
  formatDate: (at: string) => string;
  lang: Lang;
  t: Record<string, string | Record<string, string>>;
  err: string;
}

/* ------------------------------------------------------------------ */
/*  Framer-motion variants                                             */
/* ------------------------------------------------------------------ */
const containerVariant = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

const msgVariant = {
  hidden: { opacity: 0, y: 10, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 300, damping: 26 },
  },
};

/* ------------------------------------------------------------------ */
/*  ChatMessages — Pure CSS Module styling, zero inline styles         */
/* ------------------------------------------------------------------ */
export default function ChatMessages({
  msgs,
  sending,
  selectedPatient,
  formatDate,
  lang,
  t,
  err,
}: ChatMessagesProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs.length, sending]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      setShowScrollBtn(!nearBottom);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToBottom = useCallback(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, []);

  const grouped = useMemo(() => {
    const out: {
      m: ChatMessage;
      i: number;
      position: "first" | "middle" | "last" | "solo";
    }[] = [];
    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i];
      const prev = msgs[i - 1];
      const next = msgs[i + 1];
      const samePrev = prev && prev.sender === m.sender;
      const sameNext = next && next.sender === m.sender;
      let position: "first" | "middle" | "last" | "solo" = "solo";
      if (samePrev && sameNext) position = "middle";
      else if (samePrev) position = "last";
      else if (sameNext) position = "first";
      out.push({ m, i, position });
    }
    return out;
  }, [msgs]);

  return (
    <div ref={scrollRef} className={styles.msgScrollArea}>
      <div className={styles.msgInner}>
        {/* Error banner */}
        <AnimatePresence>
          {err && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className={styles.msgErrorBanner}
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{err}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {msgs.length === 0 ? (
          <EmptyState selectedPatient={selectedPatient} lang={lang} t={t} />
        ) : (
          <motion.div
            variants={containerVariant}
            initial="hidden"
            animate="show"
            className={styles.chatMessages}
          >
            {grouped.map(({ m, i, position }) => {
              const isDoctor = m.sender === "doctor";
              return (
                <motion.div
                  key={m.at + "-" + i}
                  variants={msgVariant}
                  className={
                    isDoctor
                      ? `${styles.msgRow} ${styles.msgRowUser}`
                      : `${styles.msgRow} ${styles.msgRowAi}`
                  }
                >
                  {/* Avatar */}
                  <div
                    className={
                      isDoctor
                        ? `${styles.msgAvatar} ${styles.msgAvatarUser}`
                        : `${styles.msgAvatar} ${styles.msgAvatarAi}`
                    }
                  >
                    {isDoctor ? (
                      <User className="h-3 w-3" strokeWidth={2} />
                    ) : (
                      <Stethoscope className="h-3 w-3" strokeWidth={2} />
                    )}
                  </div>

                  {/* Content column */}
                  <div className={styles.msgContent}>
                    {/* Meta row */}
                    <div className={styles.msgMeta}>
                      <span className={isDoctor ? styles.msgName : `${styles.msgName} ${styles.shimmerText}`}>
                        {isDoctor ? (lang === "en" ? "You" : "أنت") : "GidaAI"}
                      </span>
                      <span className={styles.msgTime}>{formatDate(m.at)}</span>
                    </div>

                    {/* Bubble wrapper */}
                    <div className={styles.bubbleWrap}>
                      {!isDoctor && <CopyButton text={m.text} />}
                      <div
                        className={
                          isDoctor
                            ? `${styles.msgBubble} ${styles.msgBubbleUser} ${styles["msgBubbleUser_" + position]}`
                            : `${styles.msgBubble} ${styles.msgBubbleAi} ${styles["msgBubbleAi_" + position]}`
                        }
                      >
                        <MdRenderer text={m.text} />
                      </div>
                    </div>

                    {/* Premium Action Bar — AI messages only */}
                    {!isDoctor && (
                      <div className={styles.msgActionBar}>
                        <button className={styles.msgActionBtn} title="Retry">
                          <RefreshCw className="h-3 w-3" />
                        </button>
                        <button className={styles.msgActionBtn} title="Like">
                          <ThumbsUp className="h-3 w-3" />
                        </button>
                        <button className={styles.msgActionBtn} title="Dislike">
                          <ThumbsDown className="h-3 w-3" />
                        </button>
                        <div className={styles.msgActionSep} />
                        <button className={styles.msgActionBtn} title="Copy">
                          <Copy className="h-3 w-3" />
                        </button>
                        <button className={styles.msgActionBtn} title="Share">
                          <Share2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}

            {sending && (
              <motion.div
                variants={msgVariant}
                initial="hidden"
                animate="show"
                className={`${styles.msgRow} ${styles.msgRowAi}`}
              >
                <div className={`${styles.msgAvatar} ${styles.msgAvatarAi}`}>
                  <Stethoscope className="h-3 w-3" strokeWidth={1.5} />
                </div>
                <div>
                  <div className={styles.msgMeta}>
                    <span className={styles.msgName}>GidaAI</span>
                    <span className={styles.msgTime}>{formatDate(new Date().toISOString())}</span>
                  </div>
                  <div className={styles.typingWave}>
                    {[8,14,10,16,8].map((h, i) => (
                      <span key={i} className={styles.typingWaveBar} style={{ height: h, animationDelay: `${i * 0.12}s` }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>

      {/* Scroll-to-bottom */}
      <AnimatePresence>
        {showScrollBtn && (
          <motion.button
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.2 }}
            type="button"
            onClick={scrollToBottom}
            className={styles.scrollToBottom}
            aria-label="Scroll to bottom"
          >
            <ChevronDown className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  CopyButton                                                         */
/* ------------------------------------------------------------------ */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text]);

  return (
    <button type="button" onClick={handleCopy} className={styles.copyBtn} aria-label="Copy response" title="Copy">
      {copied ? (
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
      ) : (
        <Copy className="h-3.5 w-3.5" strokeWidth={2} />
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  MarkdownRenderer — 100% CSS Module classes, zero inline styles     */
/* ------------------------------------------------------------------ */
function MdRenderer({ text }: { text: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => <p className={styles.mdP}>{children}</p>,
        strong: ({ children }) => <strong className={styles.mdStrong}>{children}</strong>,
        em: ({ children }) => <em className={styles.mdEm}>{children}</em>,
        code: ({ children, className }) => {
          const isBlock = className?.includes("language-");
          if (isBlock) {
            return (
              <pre className={styles.mdPre}>
                <code>{children}</code>
              </pre>
            );
          }
          return <code className={styles.mdCode}>{children}</code>;
        },
        pre: ({ children }) => <>{children}</>,
        ul: ({ children }) => <ul className={styles.mdUl}>{children}</ul>,
        ol: ({ children }) => <ol className={styles.mdOl}>{children}</ol>,
        li: ({ children }) => <li className={styles.mdLi}>{children}</li>,
        blockquote: ({ children }) => <blockquote className={styles.mdBlockquote}>{children}</blockquote>,
        h1: ({ children }) => <h1 className={styles.mdH1}>{children}</h1>,
        h2: ({ children }) => <h2 className={styles.mdH2}>{children}</h2>,
        h3: ({ children }) => <h3 className={styles.mdH3}>{children}</h3>,
        a: ({ children, href }) => (
          <a href={href} target="_blank" rel="noopener noreferrer" className={styles.mdA}>
            {children}
          </a>
        ),
        hr: () => <hr className={styles.mdHr} />,
        table: ({ children }) => (
          <div className={styles.mdTableWrap}>
            <table className={styles.mdTable}>{children}</table>
          </div>
        ),
        thead: ({ children }) => <thead className={styles.mdThead}>{children}</thead>,
        th: ({ children }) => <th className={styles.mdTh}>{children}</th>,
        td: ({ children }) => <td className={styles.mdTd}>{children}</td>,
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

/* ------------------------------------------------------------------ */
/*  EmptyState                                                         */
/* ------------------------------------------------------------------ */
function EmptyState({
  selectedPatient,
  lang,
  t,
}: {
  selectedPatient: PatientRecord | undefined;
  lang: Lang;
  t: Record<string, string | Record<string, string>>;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={styles.emptyState}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className={styles.emptyOrb}
      >
        <div className={styles.emptyOrbRing} />
        <div className={styles.emptyOrbInner} />
        <Stethoscope className="relative z-10 h-6 w-6" strokeWidth={1.5} />
      </motion.div>

      <motion.h3
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className={styles.emptyTitle}
      >
        {selectedPatient
          ? (t.helloWithPatient as string) + " " + selectedPatient.fullName
          : (t.helloSupport as string)}
      </motion.h3>

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className={styles.emptySub}
      >
        {selectedPatient
          ? lang === "en"
            ? "Ask anything about this patient. I will analyze their full clinical data, imaging, and reports."
            : "اسأل أي شيء عن هذا المريض. سأحلل بياناته السريرية الكاملة والأشعة والتقارير."
          : (t.noPatient as string)}
      </motion.p>

      {selectedPatient && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className={styles.emptyChips}
        >
          {(
            [
              lang === "en" ? "Summarize clinical data" : "ملخص البيانات السريرية",
              lang === "en" ? "What are the surgical risks?" : "ما هي مخاطر الجراحة؟",
              lang === "en" ? "Review imaging findings" : "مراجعة نتائج الأشعة",
            ] as string[]
          ).map((q, i) => (
            <span key={i} className={styles.emptyChip}>
              {q}
            </span>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
