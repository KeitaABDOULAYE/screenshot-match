import { DISCLAIMER, type Report, type ReportLine } from "@/lib/calc/types";

const REPLACEMENTS: [RegExp, string][] = [
  [/ρ/g, "rho"], [/φ/g, "phi"], [/Φ/g, "Phi"], [/Δ/g, "Delta "], [/η/g, "eta"], [/λ/g, "lambda"], [/θ/g, "theta"],
  [/Σ/g, "Somme"], [/√/g, "racine"], [/≤/g, "<="], [/≥/g, ">="], [/Ω/g, "ohm"], [/≈/g, "~"], [/⇔/g, "<=>"],
  [/→/g, "->"], [/[—–]/g, "-"], [/[’‘]/g, "'"], [/[\u00a0\u202f]/g, " "],
];

/** Les polices intégrées au PDF ne couvrent que le latin : les symboles sont écrits en toutes lettres. */
function plain(text: string): string {
  return REPLACEMENTS.reduce((t, [re, to]) => t.replace(re, to), text);
}

const STATUS_LABEL = { ok: "Conforme", warn: "Attention", fail: "Non conforme", info: "Information" } as const;

export async function exportReportsPdf(opts: {
  filename: string;
  title: string;
  subtitle?: string;
  meta?: ReportLine[];
  reports: Report[];
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const M = 16;
  let y = 0;

  const ensure = (h: number) => {
    if (y + h > 280) {
      doc.addPage();
      y = 18;
    }
  };
  const text = (value: string, size = 10, style: "normal" | "bold" = "normal", indent = 0, color: [number, number, number] = [25, 32, 60]) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(plain(value), W - 2 * M - indent) as string[];
    for (const line of lines) {
      ensure(size * 0.5);
      doc.text(line, M + indent, y);
      y += size * 0.45;
    }
  };
  const heading = (value: string) => {
    y += 3;
    ensure(10);
    text(value, 11, "bold", 0, [30, 64, 175]);
    y += 1;
  };

  doc.setFillColor(15, 27, 70);
  doc.rect(0, 0, W, 30, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text("XYNERGIX CI", M, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(plain(`Note de calcul - ${new Date().toLocaleDateString("fr-FR")}`), M, 21);
  y = 40;
  text(opts.title, 15, "bold");
  y += 1;
  if (opts.subtitle) text(opts.subtitle, 10);
  for (const m of opts.meta ?? []) text(`${m.label} : ${m.value}`, 10);

  opts.reports.forEach((r, i) => {
    y += 5;
    ensure(30);
    doc.setDrawColor(63, 208, 238);
    doc.setLineWidth(0.6);
    doc.line(M, y - 3, W - M, y - 3);
    y += 3;
    text(`${i + 1}. ${r.title}`, 13, "bold");
    heading("Données d'entrée");
    for (const l of r.inputs) text(`${l.label} : ${l.value}`, 9.5, "normal", 2);
    if (r.table) {
      heading("Détail");
      text(r.table.head.join("  |  "), 9, "bold", 2);
      for (const row of r.table.rows) text(row.join("  |  "), 9, "normal", 2);
    }
    heading("Résultats");
    for (const l of r.summary) text(`${l.label} : ${l.value}`, 10, "bold", 2);
    heading("Vérifications");
    for (const c of r.checks) text(`[${STATUS_LABEL[c.status]}] ${c.label} - ${c.detail}`, 9.5, "normal", 2);
    heading("Justification et formules");
    for (const s of r.steps) {
      text(`${s.title} : ${s.formula}`, 9.5, "bold", 2);
      text(s.detail, 9.5, "normal", 6);
    }
    heading("Hypothèses");
    for (const h of r.hypotheses) text(`- ${h}`, 9.5, "normal", 2);
    heading("Limites du calcul");
    for (const h of r.limits) text(`- ${h}`, 9.5, "normal", 2);
    heading("Références");
    for (const h of r.references) text(`- ${h}`, 9.5, "normal", 2);
  });

  y += 6;
  text(DISCLAIMER, 8.5, "normal", 0, [90, 100, 130]);
  doc.save(opts.filename);
}

export function slugify(name: string): string {
  return (
    name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "projet"
  );
}
