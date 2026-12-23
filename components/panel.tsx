"use client";
import { useId, useState } from "react";

export type TableData = { head: string[]; rows: (string | number)[][] };

/** One chart with its "Explain this chart" button and a table view of the same numbers. */
export function Panel({ title, explanation, table, className = "", children }: { title: string; explanation: string; table?: TableData; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  return (
    <section className={`panel ${className}`} aria-labelledby={`${id}t`}>
      <h2 id={`${id}t`}>{title}</h2>
      <div className="panel-body">
        {asTable && table ? <DataTable data={table} caption={title} /> : children}
      </div>
      <div className="panel-actions">
        <button type="button" className="explain" aria-expanded={open} aria-controls={`${id}e`} onClick={() => setOpen(!open)}>
          {open ? "Hide explanation" : "Explain this chart"}
        </button>
        {table && (
          <button type="button" className="quiet" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>
            {asTable ? "Show as chart" : "Show as table"}
          </button>
        )}
      </div>
      <div id={`${id}e`} hidden={!open} className="explanation"><p>{explanation}</p></div>
    </section>
  );
}

export function DataTable({ data, caption }: { data: TableData; caption: string }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={`${caption}, table`}>
      <table>
        <thead><tr>{data.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{data.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
