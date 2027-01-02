export const STEP_STATUS = ['Non commencée', 'En cours', 'Terminée', 'À corriger'] as const;
export type StepStatus = typeof STEP_STATUS[number];
export interface ProjectStep { status: StepStatus; notes: string; evidence: string }
export interface Workflow { steps: ProjectStep[] }
export const PROJECT_STEPS = [
  { title: 'Identification du projet', detail: 'Bâtiment, localisation, besoins du client et caractéristiques de l’alimentation.', kinds: [] },
  { title: 'Analyse des besoins', detail: 'Recensez les récepteurs, équipements spécialisés, besoins en prises et éclairage.', kinds: [] },
  { title: 'Bilan de puissance', detail: 'Puissances installées et appelées, coefficients ku/ks et courant d’emploi.', kinds: ['bilan-puissance'] },
  { title: 'Conception de l’installation', detail: 'Organisation des circuits, architecture de distribution et répartition des phases.', kinds: ['schema'] },
  { title: 'Dimensionnement', detail: 'Câbles, protections, chutes de tension, éclairage, moteurs et mise à la terre.', kinds: ['cables', 'protections', 'chute-tension', 'terre', 'eclairage', 'moteurs'] },
  { title: 'Réalisation des schémas', detail: 'Schémas de distribution, commande/puissance industrielle et implantation des appareils dans les coffrets.', kinds: ['schema', 'schema-libre', 'schema-industriel', 'schema-inversion', 'schema-etoile-triangle', 'schema-variateur', 'coffret'] },
  { title: 'Quantitatif et matériel', detail: 'Matériels, câbles, accessoires, quantités et références techniques à vérifier.', kinds: ['devis'] },
  { title: 'Devis', detail: 'Prix fournisseurs, main-d’œuvre, frais et conditions commerciales.', kinds: ['devis'] },
  { title: 'Vérifications finales', detail: 'Relisez les résultats et hypothèses, identifiez les données manquantes et consignez votre vérification humaine.', kinds: ['*'] },
  { title: 'Rapport final', detail: 'Rassemblez les informations générales, notes, résultats et devis. Les vues capturées dans les rapports enregistrés sont reprises dans le PDF global.', kinds: ['*'] },
] as const;
export interface WorkflowDocument { id: string; kind: string; updated_at: string }
export function readWorkflow(raw: unknown): Workflow {
  const steps = raw && typeof raw === 'object' && 'steps' in raw && Array.isArray(raw.steps) ? raw.steps : [];
  return { steps: PROJECT_STEPS.map((_, i) => {
    const s: unknown = steps[i];
    if (!s || typeof s !== 'object') return { status: 'Non commencée', notes: '', evidence: '' };
    const rec = s as Record<string, unknown>;
    return { status: STEP_STATUS.includes(rec['status'] as StepStatus) ? rec['status'] as StepStatus : 'Non commencée', notes: typeof rec['notes'] === 'string' ? rec['notes'].slice(0, 3000) : '', evidence: typeof rec['evidence'] === 'string' ? rec['evidence'] : '' };
  }) };
}
export function stepEvidence(index: number, documents: WorkflowDocument[]) {
  const kinds: readonly string[] = PROJECT_STEPS[index]?.kinds ?? [];
  return documents.filter(d => kinds.includes('*') || kinds.includes(d.kind)).map(d => `${d.id}:${d.updated_at}`).sort().join('|');
}
export function effectiveWorkflow(raw: unknown, documents: WorkflowDocument[]): Workflow {
  const workflow = readWorkflow(raw);
  let stale = false;
  return { steps: workflow.steps.map((s, i) => {
    if (s.status === 'Terminée' && s.evidence !== stepEvidence(i, documents)) stale = true;
    if (s.status === 'À corriger') stale = true;
    return stale && s.status !== 'Non commencée' ? { ...s, status: 'À corriger' } : s;
  }) };
}
export function setWorkflowStep(workflow: Workflow, index: number, patch: Partial<ProjectStep>, documents: WorkflowDocument[]): Workflow {
  if (!Number.isInteger(index) || index < 0 || index >= 10) throw new Error('Étape invalide.');
  const current = workflow.steps[index];
  if (!current) throw new Error('Étape absente.');
  const next = { ...current, ...patch };
  if (!STEP_STATUS.includes(next.status)) throw new Error('État invalide.');
  if (next.status === 'Terminée' && workflow.steps.slice(0, index).some(s => s.status !== 'Terminée')) throw new Error('Terminez ou revérifiez les étapes précédentes avant de terminer cette étape.');
  if (next.status === 'Terminée' && !next.notes.trim()) throw new Error('Consignez votre travail et les vérifications effectuées avant de terminer cette étape.');
  if (next.notes.length > 3000) throw new Error('Les notes sont limitées à 3 000 caractères.');
  next.evidence = next.status === 'Terminée' ? stepEvidence(index, documents) : current.evidence;
  const changed = next.status !== current.status || next.notes !== current.notes || next.evidence !== current.evidence;
  return { steps: workflow.steps.map((s, i) => i === index ? next : changed && i > index && s.status !== 'Non commencée' ? { ...s, status: 'À corriger' } : s) };
}
export function invalidateWorkflow(raw: unknown): Workflow {
  return { steps: readWorkflow(raw).steps.map(s => s.status === 'Non commencée' ? s : { ...s, status: 'À corriger' }) };
}
export function workflowProgress(workflow: Workflow) { return workflow.steps.filter(s => s.status === 'Terminée').length * 10; }
