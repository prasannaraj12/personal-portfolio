import type { Chapter } from "@/lib/chapters";

/** The film slate that opens every chapter: number · place · hour. */
export function ChapterSlate({ chapter, tone = "amber" }: { chapter: Chapter; tone?: "amber" | "ink" }) {
  return (
    <p className={`slate ${tone === "ink" ? "slate-ink" : ""}`}>
      <span className="slate-n">Ch.{chapter.n}</span>
      <span aria-hidden className="slate-rule" />
      <span>{chapter.place}</span>
      <span className="slate-time">
        {chapter.time} · {chapter.light}
      </span>
    </p>
  );
}

/** A heading revealed as masked lines. Each array item is one line. */
export function LinesTitle({
  id,
  lines,
  className = "",
  as: Tag = "h2",
}: {
  id?: string;
  lines: React.ReactNode[];
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <Tag id={id} className={className} data-reveal="lines">
      {lines.map((line, i) => (
        <span key={i} className="rl">
          <span>{line}</span>
        </span>
      ))}
    </Tag>
  );
}
