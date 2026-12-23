import type { Metadata } from "next";
import { Sources } from "@/components/advice";
import { LIBRARY, SOURCES } from "@/lib/library";

export const metadata: Metadata = { title: "Advice library" };

export default function Page() {
  const own = LIBRARY.filter((i) => !i.sources.length).length;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Advice library</h1>
          <p>All advice in this app comes from these {LIBRARY.length} ideas and drills. {LIBRARY.length - own} have a source. The other {own} are coaching suggestions with no research behind them.</p>
        </div>
      </div>
      <div className="library">
        {LIBRARY.map((i) => (
          <article key={i.id}>
            <h2>{i.title}</h2>
            <p><span className="kind">{i.type}:</span> {i.text}</p>
            <Sources item={i} />
          </article>
        ))}
      </div>
      <section className="source-list">
        <h2>Sources</h2>
        <p>The studies looked at national-level, professional or tournament players, so the results may not fit every club player. LTA Padel is the padel section of the Lawn Tennis Association, which governs tennis and padel in Great Britain.</p>
        <ul>{SOURCES.map((s) => <li key={s.id}>{s.full} <a href={s.url} target="_blank" rel="noreferrer">Open the source</a></li>)}</ul>
      </section>
    </>
  );
}
