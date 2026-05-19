"use client";

import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import styles from "./v0-chat-composer.module.css";
import {
  ArrowUpIcon,
  Paperclip,
  Stethoscope,
  FileText,
  Scan,
  Dna,
  FlaskConical,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Auto-resize hook                                                   */
/* ------------------------------------------------------------------ */
interface UseAutoResizeTextareaProps {
  minHeight: number;
  maxHeight?: number;
}

function useAutoResizeTextarea({ minHeight, maxHeight }: UseAutoResizeTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      if (reset) {
        textarea.style.height = `${minHeight}px`;
        return;
      }
      textarea.style.height = `${minHeight}px`;
      const newHeight = Math.max(
        minHeight,
        Math.min(textarea.scrollHeight, maxHeight ?? Number.POSITIVE_INFINITY)
      );
      textarea.style.height = `${newHeight}px`;
    },
    [minHeight, maxHeight]
  );

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) textarea.style.height = `${minHeight}px`;
  }, [minHeight]);

  useEffect(() => {
    const handleResize = () => adjustHeight();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [adjustHeight]);

  return { textareaRef, adjustHeight };
}

/* ------------------------------------------------------------------ */
/*  Clinical Smart-action mapping                                      */
/* ------------------------------------------------------------------ */
type Lang = "en" | "ar";

const SMART_ACTIONS: Record<
  string,
  { icon: React.ReactNode; labelEn: string; labelAr: string }
> = {
  summarize: {
    icon: <FileText className="w-3.5 h-3.5" />,
    labelEn: "Summarize",
    labelAr: "ملخص",
  },
  risks: {
    icon: <Stethoscope className="w-3.5 h-3.5" />,
    labelEn: "Surgical Risks",
    labelAr: "مخاطر الجراحة",
  },
  imaging: {
    icon: <Scan className="w-3.5 h-3.5" />,
    labelEn: "Imaging",
    labelAr: "الأشعة",
  },
  labs: {
    icon: <FlaskConical className="w-3.5 h-3.5" />,
    labelEn: "Lab Reports",
    labelAr: "المختبر",
  },
  genetics: {
    icon: <Dna className="w-3.5 h-3.5" />,
    labelEn: "Genetics",
    labelAr: "الجينات",
  },
};

function pickActions(questions: string[], lang: Lang) {
  const map = [
    { key: "summarize", match: /summarize|ملخص/i },
    { key: "risks", match: /risk|مخاطر/i },
    { key: "imaging", match: /imag|radiology|أشعة/i },
    { key: "labs", match: /lab|report|مختبر|تقارير/i },
    { key: "genetics", match: /genetic|جينات/i },
  ];
  const seen = new Set<string>();
  const out: { question: string; icon: React.ReactNode; label: string }[] = [];
  for (const q of questions) {
    for (const m of map) {
      if (m.match.test(q) && !seen.has(m.key)) {
        seen.add(m.key);
        const action = SMART_ACTIONS[m.key];
        out.push({
          question: q,
          icon: action.icon,
          label: lang === "ar" ? action.labelAr : action.labelEn,
        });
        break;
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Ripple helper                                                      */
/* ------------------------------------------------------------------ */
interface Ripple {
  x: number;
  y: number;
  id: number;
}

/* ------------------------------------------------------------------ */
/*  V0 Clinical Composer — Animated Liquid Glass Slim Bar              */
/* ------------------------------------------------------------------ */
export interface V0ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (textOverride?: string) => void;
  placeholder: string;
  disabled?: boolean;
  sending: boolean;
  smartQuestions: string[];
  lang: Lang;
}

export function V0ChatComposer({
  value,
  onChange,
  onSend,
  placeholder,
  disabled,
  sending,
  smartQuestions,
  lang,
}: V0ChatComposerProps) {
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 36,
    maxHeight: 120,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const throttleRef = useRef<number | null>(null);

  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [isFocused, setIsFocused] = useState(false);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !disabled && !sending) {
        onSend();
        adjustHeight(true);
      }
    }
  };

  /* ---- Mouse tracking (throttled) ---- */
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current || throttleRef.current) return;
    throttleRef.current = window.setTimeout(() => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        setMousePos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }
      throttleRef.current = null;
    }, 50);
  }, []);

  /* ---- Ripple on click ---- */
  const handleClick = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const ripple: Ripple = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      id: Date.now(),
    };
    setRipples((prev) => [...prev.slice(-4), ripple]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== ripple.id));
    }, 700);
  }, []);

  const canSend = value.trim() && !disabled && !sending;
  const actions = pickActions(smartQuestions, lang);

  /* Cursor gradient style */
  const cursorGrad = useMemo(
    () => ({
      background: `radial-gradient(circle 140px at ${mousePos.x}% ${mousePos.y}%, rgba(147,51,234,0.09) 0%, rgba(236,72,153,0.05) 35%, rgba(59,130,246,0.04) 60%, transparent 100%)`,
    }),
    [mousePos]
  );

  return (
    <div className={styles.composerShell}>
      {/* Composer bar */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onClick={handleClick}
        className={cn(styles.composerBox, isFocused && styles.composerBoxFocused)}
      >
        {/* Liquid glass sheen */}
        <div className={styles.glassSheen} />

        {/* Cursor-following aurora gradient */}
        <div className={styles.cursorGlow} style={cursorGrad} />

        {/* Shimmer trail */}
        <div className={styles.shimmerTrail}>
          <div className={styles.shimmerBar} />
        </div>

        {/* Ripple effects */}
        {ripples.map((r) => (
          <div
            key={r.id}
            className={styles.rippleWrap}
            style={{ left: r.x - 28, top: r.y - 28 }}
          >
            <div className={styles.rippleRing} />
          </div>
        ))}

        {/* Input row */}
        <div className={styles.composerRow}>
          {/* Attach */}
          <button
            type="button"
            aria-label={lang === "ar" ? "إرفاق ملف" : "Attach file"}
            className={styles.attachBtn}
          >
            <Paperclip className="h-4 w-4" />
          </button>

          {/* Textarea */}
          <div className={styles.inputWrap}>
            <Textarea
              ref={textareaRef as any}
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                adjustHeight();
              }}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={placeholder}
              disabled={disabled}
              aria-label={lang === "ar" ? "اكتب سؤالاً سريرياً" : "Type a clinical question"}
              className={cn(
                "w-full",
                "resize-none",
                "bg-transparent",
                "border-none",
                "text-sm",
                "focus:outline-none",
                "focus-visible:ring-0 focus-visible:ring-offset-0",
                styles.textareaReset
              )}
            />
          </div>

          {/* Send */}
          <button
            type="button"
            aria-label={lang === "ar" ? "إرسال" : "Send"}
            onClick={() => {
              if (value.trim() && !disabled && !sending) {
                onSend();
                adjustHeight(true);
              }
            }}
            disabled={sending || !value.trim() || disabled}
            className={cn(styles.sendBtn, canSend && styles.sendBtnActive)}
          >
            {sending ? (
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : (
              <ArrowUpIcon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Smart Action Pills */}
      {actions.length > 0 && (
        <div className={styles.smartPills}>
          {actions.map((a, i) => (
            <button
              key={a.question + i}
              type="button"
              onClick={() => onSend(a.question)}
              className={styles.smartPill}
            >
              <span className={styles.smartPillIcon}>{a.icon}</span>
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
