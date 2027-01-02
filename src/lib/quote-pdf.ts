import { money, quoteTotals, type QuoteValues } from '@/lib/calc/devis';

export async function exportQuotePdf(v: QuoteValues, projectName: string) {
  const t = quoteTotals(v);
  if (!t.complete) throw new Error('Complétez les prix et forfaits avant l’export.');
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const clean = (s: string) => s.replace(/[’‘]/g, "'").replace(/[\u00a0\u202f]/g, ' ').replace(/[–—]/g, '-');
  let y = 20;
  const ensure = (h: number) => { if (y + h > 275) { doc.addPage(); y = 20; } };
  const text = (s: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    const lines = doc.splitTextToSize(clean(s), 178) as string[];
    for (const line of lines) { ensure(6); doc.text(line, 16, y); y += 5; }
  };
  doc.setTextColor(15, 27, 70); doc.setFontSize(16); text('XYNERGIX CI | DEVIS', true);
  doc.setFontSize(10); y += 4;
  text(`Projet : ${projectName}`, true);
  text(`Référence : ${v.reference || 'Non renseignée'} | Date : ${v.date || 'Non renseignée'}`);
  text(`Émetteur : ${v.issuer || 'Non renseigné'}`); text(`Client : ${v.client || 'Non renseigné'}`);
  y += 8;
  const xs = [16, 106, 122, 137, 168];
  const header = () => {
    ensure(15); doc.setFillColor(15, 27, 70); doc.rect(16, y - 4, 178, 9, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
    ['Désignation', 'Qté', 'Unité', 'PU (FCFA)', 'Total (FCFA)'].forEach((s, i) => doc.text(s, xs[i]!, y + 1));
    y += 11; doc.setTextColor(15, 27, 70); doc.setFont('helvetica', 'normal');
  };
  header();
  v.lines.forEach((l, i) => {
    const lines = doc.splitTextToSize(clean(l.designation), 86) as string[];
    // Split long designations safely over pages instead of clipping a large row.
    const chunks = lines.length ? lines : [''];
    for (let j = 0; j < chunks.length; j++) {
      if (y + 7 > 275) { doc.addPage(); y = 20; header(); }
      doc.text(chunks[j]!, xs[0]!, y);
      if (j === 0) {
        const cells = [String(l.quantity).replace('.', ','), clean(l.unit).slice(0, 6), clean((l.unitPrice ?? 0).toLocaleString('fr-FR')), clean((t.amounts[i] ?? 0).toLocaleString('fr-FR'))];
        const widths = [14, 13, 29, 25];
        cells.forEach((s, index) => {
          doc.setFontSize(8);
          const measured = doc.getTextWidth(s);
          doc.setFontSize(Math.min(8, 8 * widths[index]! / Math.max(1, measured)));
          doc.text(s, xs[index + 1]!, y);
        });
        doc.setFontSize(8);
      }
      y += 4;
    }
    doc.setDrawColor(220, 225, 235); doc.line(16, y, 194, y); y += 5;
  });
  doc.setFontSize(10); y += 5;
  text(`Matériel : ${money(t.material)}`); text(`Main-d'œuvre : ${money(Math.round(v.labor ?? 0))}`); text(`Frais complémentaires : ${money(Math.round(v.fees ?? 0))}`);
  y += 3; text(`TOTAL : ${money(t.total)}`, true);
  y += 8; text('Conditions et observations', true); text(v.observations || 'Non renseignées.');
  y += 6; doc.setFontSize(8); text('Prix fournis par l’utilisateur. Aucune taxe ajoutée automatiquement. Chiffrage à vérifier avant transmission ; ce document ne vaut pas facture ni validation technique.');
  const count = doc.getNumberOfPages();
  for (let i = 1; i <= count; i++) { doc.setPage(i); doc.setFontSize(8); doc.text(`XYNERGIX CI | ${i} / ${count}`, 16, 289); }
  doc.save('xynergix-devis.pdf');
}
