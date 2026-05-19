"use client";

import { useEffect, useRef, useCallback } from "react";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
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
/*  Constants aligned with UI/UX Pro Max                               */
/* ------------------------------------------------------------------ */
const ANIM_DURATION = "200ms";
const EASE_OUT = "cubic-bezier(0, 0, 0.2, 1)";
const EASE_IN = "cubic-bezier(0.4, 0, 1, 1)";
const MIN_TOUCH_PX = 44;

/* ------------------------------------------------------------------ */
/*  Auto-resize hook (V0-style)                                        */
/* ------------------------------------------------------------------ */
interface UseAutoResizeTextareaProps {
  minHeight: number;
  maxHeight?: number;
}

function useAutoResizeTextarea({
  minHeight,
  maxHeight,
}: UseAutoResizeTextareaProps) {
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
/*  Clinical Composer — UX Pro Max Edition                            */
/* ------------------------------------------------------------------ */
export interface ClinicalComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (textOverride?: string) => void;
  placeholder: string;
  disabled?: boolean;
  sending: boolean;
  smartQuestions: string[];
  lang: Lang;
}

export function ClinicalComposer({
  value,
  onChange,
  onSend,
  placeholder,
  disabled,
  sending,
  smartQuestions,
  lang,
}: ClinicalComposerProps) {
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 56,
    maxHeight: 200,
  });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !disabled && !sending) {
        onSend();
        adjustHeight(true);
      }
    }
  };

  const canSend = value.trim() && !disabled && !sending;
  const actions = pickActions(smartQuestions, lang);

  return (
    <div className="w-full">
      {/* Composer Box */}
      <div
        className="relative rounded-2xl border transition-[border-color]"
        style={{
          background: "var(--bg-card)",
          borderColor: "var(--border-light)",
          boxShadow: "var(--shadow-card)",
          transitionDuration: ANIM_DURATION,
        }}
        onFocus={(e) => {
          // Outline glow on focus within
          const el = e.currentTarget;
          el.style.borderColor = "rgba(200,169,110,0.25)";
          el.style.boxShadow = "0 0 0 1px rgba(200,169,110,0.15), var(--shadow-card)";
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            const el = e.currentTarget;
            el.style.borderColor = "var(--border-light)";
            el.style.boxShadow = "var(--shadow-card)";
          }
        }}
      >
        {/* Textarea */}
        <div className="overflow-y-auto">
          <Textarea
            ref={textareaRef as any}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              adjustHeight();
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            aria-label={lang === "ar" ? "اكتب سؤالاً سريرياً" : "Type a clinical question"}
            className={cn(
              "w-full px-4 py-3.5",
              "resize-none",
              "bg-transparent",
              "border-none",
              "focus-visible:ring-0 focus-visible:ring-offset-0",
              "min-h-[56px]"
            )}
            style={{
              color: "var(--text-heading)",
              fontSize: 14,
              lineHeight: 1.55,
              overflow: "hidden",
            }}
          />
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between px-3 pb-3">
          {/* Left: Attach */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={lang === "ar" ? "إرفاق ملف" : "Attach file"}
              className={cn(
                "group flex items-center gap-1.5 rounded-lg transition-colors duration-150",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              )}
              style={{
                color: "var(--text-tertiary)",
                minHeight: MIN_TOUCH_PX,
                minWidth: MIN_TOUCH_PX,
                padding: "8px 10px",
                outlineColor: "rgba(200,169,110,0.4)",
                cursor: "pointer",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "var(--bg-hover)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              <Paperclip className="h-4 w-4" />
              <span
                className="hidden text-[11px] opacity-0 transition-opacity duration-150 group-hover:inline group-hover:opacity-100"
                style={{ color: "var(--text-secondary)" }}
              >
                {lang === "ar" ? "إرفاق" : "Attach"}
              </span>
            </button>
          </div>

          {/* Right: Send */}
          <div className="flex items-center gap-2">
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
              className={cn(
                "flex items-center justify-center rounded-lg border text-sm font-medium",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                canSend
                  ? "hover:brightness-110"
                  : ""
              )}
              style={{
                background: canSend ? "var(--accent-color)" : "transparent",
                color: canSend ? "var(--obsidian-950)" : "var(--text-muted)",
                borderColor: canSend ? "transparent" : "var(--border-light)",
                opacity: canSend ? 1 : 0.45,
                cursor: canSend ? "pointer" : "not-allowed",
                minHeight: MIN_TOUCH_PX,
                minWidth: MIN_TOUCH_PX,
                outlineColor: "rgba(200,169,110,0.4)",
                transition: `all ${ANIM_DURATION} ${EASE_OUT}, opacity ${ANIM_DURATION} ${EASE_IN}`,
                padding: "8px 12px",
              }}
            >
              {sending ? (
                <svg
                  className="h-4 w-4 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              ) : (
                <ArrowUpIcon className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="sr-only">
                {lang === "ar" ? "إرسال" : "Send"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Smart Action Pills */}
      {actions.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {actions.map((a, i) => (
            <button
              key={a.question + i}
              type="button"
              onClick={() => onSend(a.question)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                "select-none"
              )}
              style={{
                background: "var(--bg-card)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-tertiary)",
                cursor: "pointer",
                minHeight: 36,
                outlineColor: "rgba(200,169,110,0.35)",
                transition: `background ${ANIM_DURATION} ${EASE_OUT}, border-color ${ANIM_DURATION} ${EASE_OUT}, color ${ANIM_DURATION} ${EASE_OUT}, transform 100ms ${EASE_OUT}`,
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget;
                el.style.background = "var(--bg-hover)";
                el.style.borderColor = "var(--border-light)";
                el.style.color = "var(--text-heading)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget;
                el.style.background = "var(--bg-card)";
                el.style.borderColor = "var(--border-subtle)";
                el.style.color = "var(--text-tertiary)";
                el.style.transform = "scale(1)";
              }}
              onMouseDown={(e) => {
                e.currentTarget.style.transform = "scale(0.96)";
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
            >
              {a.icon}
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
