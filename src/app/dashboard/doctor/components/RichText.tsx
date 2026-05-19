"use client";

function InlineFormatted({ text }: { text: string }) {
  if (!text) return null;
  const regex = /\*\*(.+?)\*\*|\*([^*]+)\*|(`[^`]+`)/g;
  const tokens: { type: "text" | "bold" | "italic" | "code"; value: string }[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    if (match[1]) tokens.push({ type: "bold", value: match[1] });
    else if (match[2]) tokens.push({ type: "italic", value: match[2] });
    else if (match[3]) tokens.push({ type: "code", value: match[3].slice(1, -1) });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }
  return (
    <>
      {tokens.map((t, i) => {
        if (t.type === "bold") return <strong key={i} className="font-semibold text-zinc-200">{t.value}</strong>;
        if (t.type === "italic") return <em key={i} className="italic text-zinc-300">{t.value}</em>;
        if (t.type === "code")
          return (
            <code key={i} className="rounded bg-white/5 px-1 py-0.5 text-[13px] text-[#c4a882]">
              {t.value}
            </code>
          );
        return <span key={i}>{t.value}</span>;
      })}
    </>
  );
}

export default function RichText({ text }: { text: string }) {
  if (!text.includes("\n") && !text.includes("`") && !text.includes("*") && !text.includes(">")) {
    return <p className="text-[15px] leading-relaxed text-zinc-300">{text}</p>;
  }
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre key={blockKey++} className="my-3 overflow-x-auto rounded-lg border border-white/5 bg-black p-4 text-[13px] text-zinc-300">
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
    } else if (line.trim().startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote key={blockKey++} className="my-3 border-l-2 border-[#c4a882]/40 pl-4 text-zinc-400 italic">
          <InlineFormatted text={quoteLines.join("\n")} />
        </blockquote>
      );
    } else if (/^\s*[-*]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s/, ""));
        i++;
      }
      blocks.push(
        <ul key={blockKey++} className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-300">
          {items.map((item, idx) => (
            <li key={idx}>
              <InlineFormatted text={item} />
            </li>
          ))}
        </ul>
      );
    } else if (/^\s*\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s/, ""));
        i++;
      }
      blocks.push(
        <ol key={blockKey++} className="my-3 list-decimal space-y-1 pl-5 text-[15px] text-zinc-300">
          {items.map((item, idx) => (
            <li key={idx}>
              <InlineFormatted text={item} />
            </li>
          ))}
        </ol>
      );
    } else if (line.trim() === "") {
      i++;
    } else {
      const paraLines: string[] = [line];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !lines[i].trim().startsWith("```") &&
        !lines[i].trim().startsWith("> ") &&
        !/^\s*[-*]\s/.test(lines[i]) &&
        !/^\s*\d+\.\s/.test(lines[i])
      ) {
        paraLines.push(lines[i]);
        i++;
      }
      blocks.push(
        <p key={blockKey++} className="text-[15px] leading-relaxed text-zinc-300">
          <InlineFormatted text={paraLines.join("\n")} />
        </p>
      );
    }
  }
  return <div className="space-y-1">{blocks}</div>;
}
