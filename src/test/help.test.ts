import { describe, expect, it } from 'vitest';
import { filterHelp, HELP_TOPICS } from '@/lib/help';
import { helpTopicForPath } from '@/lib/help-context';
describe('Aide contextuelle', () => {
  it('ouvre le guide du variateur plutôt qu’un guide générique', () => {
    expect(helpTopicForPath('/schemas-variateur')).toBe('variateur');
  });
  it('dirige le devis vers son guide sans copier l’identifiant du projet', () => {
    expect(helpTopicForPath('/projets/identifiant-prive/devis')).toBe('devis');
    expect(helpTopicForPath('/projets/identifiant-prive')).toBe('projets');
  });
  it('couvre chaque calcul public avec son sujet', () => {
    for (const id of ['bilan-puissance', 'cables', 'protections', 'chute-tension', 'moteurs', 'terre', 'eclairage']) {
      expect(helpTopicForPath(`/dimensionnement/${id}/`)).toBe(id);
      expect(HELP_TOPICS.some(t => t.id === id)).toBe(true);
    }
  });
  it('ne remplace pas une page inconnue ou l’aide par un guide arbitraire', () => {
    expect(helpTopicForPath('/aide')).toBeUndefined();
    expect(helpTopicForPath('/schemas-inconnu')).toBeUndefined();
  });
});
describe('Recherche de guides', () => {
  it('trouve l’étoile-triangle sans accents et sans distinction de casse', () => {
    expect(filterHelp('ETOILE').map(t => t.id)).toContain('etoile-triangle');
  });
  it('combine catégorie et mots au lieu d’ignorer le filtre', () => {
    expect(filterHelp('variateur', 'conception').map(t => t.id)).toEqual(['variateur']);
    expect(filterHelp('variateur', 'decouverte')).toEqual([]);
  });
  it('affiche zéro résultat pour un terme ou une catégorie inconnus', () => {
    expect(filterHelp('zzzzzz-introuvable')).toEqual([]);
    expect(filterHelp('', 'categorie-inconnue')).toEqual([]);
  });
});
