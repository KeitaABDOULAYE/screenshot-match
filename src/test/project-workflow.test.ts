import { describe, expect, it } from 'vitest';
import { effectiveWorkflow, invalidateWorkflow, PROJECT_STEPS, readWorkflow, setWorkflowStep, workflowProgress } from '@/lib/project-workflow';

describe('parcours des projets', () => {
  it('initialise exactement dix étapes, sans terminer automatiquement un travail', () => {
    const w = readWorkflow(null);
    expect(PROJECT_STEPS).toHaveLength(10);
    expect(w.steps).toHaveLength(10);
    expect(w.steps.every(s => s.status === 'Non commencée')).toBe(true);
    expect(workflowProgress(w)).toBe(0);
  });
  it('permet la préparation mais réserve la fin aux étapes précédentes terminées et aux notes renseignées', () => {
    const w = readWorkflow(null);
    expect(setWorkflowStep(w, 5, { status: 'En cours', notes: 'Préparation' }, []).steps[5]?.status).toBe('En cours');
    expect(() => setWorkflowStep(w, 1, { status: 'Terminée', notes: 'Analyse' }, [])).toThrow('précédentes');
    expect(() => setWorkflowStep(w, 0, { status: 'Terminée' }, [])).toThrow('Consignez');
    const first = setWorkflowStep(w, 0, { status: 'Terminée', notes: 'Identification vérifiée' }, []);
    expect(workflowProgress(first)).toBe(10);
    expect(workflowProgress(setWorkflowStep(first, 1, { status: 'Terminée', notes: 'Analyse vérifiée' }, []))).toBe(20);
  });
  it('signale les étapes ultérieures comme à corriger après une modification antérieure', () => {
    let w = readWorkflow(null);
    w = setWorkflowStep(w, 0, { status: 'Terminée', notes: 'Identification' }, []);
    w = setWorkflowStep(w, 1, { status: 'Terminée', notes: 'Analyse' }, []);
    const next = setWorkflowStep(w, 0, { notes: 'Nouvelle surface' }, []);
    expect(next.steps[1]?.status).toBe('À corriger');
    expect(next.steps[2]?.status).toBe('Non commencée');
    expect(next.steps[1]?.notes).toBe('Analyse');
  });
  it('détecte la modification, l’ajout et la suppression des documents associés après vérification', () => {
    const docs = [{ id: 'bilan1', kind: 'bilan-puissance', updated_at: 'v1' }];
    let w = readWorkflow(null);
    for (let i = 0; i < 4; i++) w = setWorkflowStep(w, i, { status: 'Terminée', notes: `Travail ${i}` }, docs);
    expect(effectiveWorkflow(w, docs).steps[2]?.status).toBe('Terminée');
    expect(effectiveWorkflow(w, [{ ...docs[0]!, updated_at: 'v2' }]).steps[2]?.status).toBe('À corriger');
    expect(effectiveWorkflow(w, []).steps[3]?.status).toBe('À corriger');
    expect(effectiveWorkflow(w, [...docs, { id: 'bilan2', kind: 'bilan-puissance', updated_at: 'v1' }]).steps[2]?.status).toBe('À corriger');
    expect(effectiveWorkflow(w, [...docs, { id: 'other', kind: 'moteurs', updated_at: 'v2' }]).steps[2]?.status).toBe('Terminée');
  });
  it('permet de revérifier les étapes dans l’ordre après évolution des documents', () => {
    const docs = [{ id: 'bilan1', kind: 'bilan-puissance', updated_at: 'v1' }];
    let w = readWorkflow(null);
    for (let i = 0; i < 4; i++) w = setWorkflowStep(w, i, { status: 'Terminée', notes: `Travail ${i}` }, docs);
    const nextDocs = [{ ...docs[0]!, updated_at: 'v2' }];
    w = effectiveWorkflow(w, nextDocs);
    w = setWorkflowStep(w, 2, { status: 'Terminée' }, nextDocs);
    w = setWorkflowStep(w, 3, { status: 'Terminée' }, nextDocs);
    expect(workflowProgress(effectiveWorkflow(w, nextDocs))).toBe(40);
  });
  it('préserve les notes et invalide l’avancement après modification de l’identification', () => {
    const w = setWorkflowStep(readWorkflow(null), 0, { notes: 'Notes à conserver', status: 'Terminée' }, []);
    expect(invalidateWorkflow(w).steps[0]).toMatchObject({ notes: 'Notes à conserver', status: 'À corriger' });
    expect(readWorkflow({ steps: [{ status: 'Autre' }] }).steps[0]?.status).toBe('Non commencée');
  });
});
