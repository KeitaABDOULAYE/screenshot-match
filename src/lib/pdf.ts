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

const STATUS_LABEL = { ok: "Critère satisfait", warn: "Attention", fail: "Critère non satisfait", info: "Information" } as const;

export interface ReportsPdfOptions {
  filename: string;
  title: string;
  subtitle?: string;
  meta?: ReportLine[];
  reports: Report[];
}

export async function buildReportsPdf(opts: ReportsPdfOptions) {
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
  for(const r of opts.reports) for(const drawing of r.drawings??[]) {
    const {drawingPngTiles}=await import('@/lib/report-drawings');
    const tiles=await drawingPngTiles(drawing);
    for(let i=0;i<tiles.length;i++) {
      const tile=tiles[i]!;
      doc.addPage('a4','landscape');
      doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(25,32,60);
      doc.text(doc.splitTextToSize(plain(`${r.title} · ${drawing.title} · planche ${i+1}/${tiles.length}`),270),12,12);
      doc.setFont('helvetica','normal');doc.setFontSize(8);
      doc.text(plain(`Dessin déclaré · fenêtre graphique X=${tile.x}, Y=${tile.y} · non validé pour exécution`),12,24);
      const scale=Math.min(273/tile.width,162/tile.height,0.4);
      doc.addImage(tile.png,'PNG',12,30,tile.width*scale,tile.height*scale);
      doc.text(plain('Les croisements ne sont pas des connexions. Notices, raccordements et sécurité à vérifier.'),12,202);
    }
  }
  return doc.output('blob');
}

export async function exportReportsPdf(opts: ReportsPdfOptions) {
  const blob=await buildReportsPdf(opts);
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=opts.filename;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

export function slugify(name: string): string {
  return (
    name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "projet"
  );
}
