"use client";
import { libraryItem, type LibraryItem, sourceOf } from "@/lib/library";
import { toggleFocus, useMemory } from "@/lib/store";

export function Sources({ item }: { item: LibraryItem }) {
  if (!item.sources.length) return <p className="sources"><strong>Coaching suggestion.</strong> There is no research behind this one.</p>;
  return (
    <p className="sources">
      Source: {item.sources.map((id, i) => {
        const s = sourceOf(id);
        return <span key={id}>{i > 0 && "; "}<a href={s.url} target="_blank" rel="noreferrer" title={s.full}>{s.short}</a> ({s.kind.toLowerCase()})</span>;
      })}
    </p>
  );
}

/** One idea or drill, with its checked text and its source. */
export function AdviceItem({ id, weekId, children, heading: H = "h3" }: { id: string; weekId: string; children?: React.ReactNode; heading?: "h2" | "h3" }) {
  const { focus } = useMemory();
  const item = libraryItem(id);
  if (!item) return null;
  const on = focus.some((f) => f.item === id);
  return (
    <article className="advice">
      <H>{item.title}</H>
      {children}
      <p><span className="kind">{item.type}:</span> {item.text}</p>
      <Sources item={item} />
      <button type="button" className="quiet" aria-pressed={on} onClick={() => toggleFocus(id, weekId)}>{on ? "✓ On my list" : "Add to my list"}</button>
    </article>
  );
}
