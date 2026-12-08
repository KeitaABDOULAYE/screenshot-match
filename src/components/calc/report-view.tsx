import { CircleAlert, CircleCheck, CircleX, Info } from "lucide-react";

import { DISCLAIMER, type Report, type ReportBody, type Status } from "@/lib/calc/types";

const STATUS = {
  ok: { icon: CircleCheck, cls: "bg-success-soft text-success", label: "Conforme" },
  warn: { icon: CircleAlert, cls: "bg-warning-soft text-warning", label: "Attention" },
  fail: { icon: CircleX, cls: "bg-danger-soft text-destructive", label: "Non conforme" },
  info: { icon: Info, cls: "bg-accent text-cyan-deep", label: "Information" },
} satisfies Record<Status, unknown>;

function Section({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-lg border bg-card">
      <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-foreground marker:text-primary">{title}</summary>
      <div className="border-t px-4 py-3 text-sm">{children}</div>
    </details>
  );
}

export function ReportView({ report, showInputs = false }: { report: Report | ReportBody; showInputs?: boolean }) {
  return (
    <div className="space-y-4">
      {showInputs && "inputs" in report && (
        <Section title="Données d'entrée">
          <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {report.inputs.map((l) => (
              <div key={l.label} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{l.label}</dt>
                <dd className="text-right font-medium">{l.value}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      <dl className="grid gap-3 sm:grid-cols-2">
        {report.summary.map((l, i) => (
          <div key={l.label} className={`rounded-lg border p-3 ${i === 0 ? "border-primary/40 bg-primary/5 sm:col-span-2" : "bg-card"}`}>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{l.label}</dt>
            <dd className={`mt-1 font-mono font-semibold text-foreground ${i === 0 ? "text-2xl" : "text-base"}`}>{l.value}</dd>
          </div>
        ))}
      </dl>
      <ul className="space-y-2">
        {report.checks.map((c) => {
          const s = STATUS[c.status];
          return (
            <li key={c.label} className={`grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg p-3 ${s.cls}`}>
              <s.icon className="mt-0.5 size-5 shrink-0" aria-label={s.label} />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{c.label}</p>
                <p className="text-sm text-foreground">{c.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {report.table && (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[32rem] text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>{report.table.head.map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {report.table.rows.map((row, i) => (
                <tr key={i} className="border-t">{row.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Section title="Justification et formules" open>
        <ol className="space-y-3">
          {report.steps.map((s, i) => (
            <li key={s.title}>
              <p className="font-semibold">{i + 1}. {s.title}</p>
              <p className="my-1 overflow-x-auto rounded bg-navy px-3 py-2 font-mono text-[13px] text-navy-foreground">{s.formula}</p>
              <p className="text-muted-foreground">{s.detail}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section title="Hypothèses">
        <ul className="list-disc space-y-1 pl-5">{report.hypotheses.map((h) => <li key={h}>{h}</li>)}</ul>
      </Section>
      <Section title="Limites du calcul">
        <ul className="list-disc space-y-1 pl-5">{report.limits.map((h) => <li key={h}>{h}</li>)}</ul>
      </Section>
      <Section title="Références">
        <ul className="list-disc space-y-1 pl-5">{report.references.map((h) => <li key={h}>{h}</li>)}</ul>
      </Section>
      <p className="rounded-lg border border-warning/30 bg-warning-soft p-3 text-xs text-foreground">{DISCLAIMER}</p>
    </div>
  );
}
