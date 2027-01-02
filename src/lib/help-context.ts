/** Fixed help coverage for existing screens; no user data is copied into help URLs. */
export function helpTopicForPath(path: string): string | undefined {
  const p = path.replace(/\/+$/, '') || '/';
  const exact: Record<string, string> = {
    '/': 'bienvenue', '/dimensionnement': 'dimensionnement', '/calculatrices': 'calculatrices',
    '/schemas': 'schemas', '/schemas-libres': 'schemas-libres', '/coffrets': 'coffrets', '/schemas-industriels': 'demarrage-direct',
    '/schemas-inversion': 'inversion', '/schemas-etoile-triangle': 'etoile-triangle',
    '/schemas-variateur': 'variateur', '/generateur': 'generateur', '/bibliotheque': 'bibliotheque',
    '/abonnement': 'offre', '/auth': 'connexion', '/reset-password': 'connexion', '/compte': 'connexion',
    '/devis-generateur': 'devis',
  };
  if (exact[p]) return exact[p];
  if (/^\/projets\/[^/]+\/devis$/.test(p)) return 'devis';
  if (p === '/projets' || p.startsWith('/projets/')) return 'projets';
  if (p === '/normes' || p.startsWith('/normes/')) return 'normes';
  if (p === '/formation' || p.startsWith('/formation/')) return 'formation';
  const calc = /^\/dimensionnement\/(bilan-puissance|cables|protections|chute-tension|moteurs|terre|eclairage)$/.exec(p);
  return calc?.[1];
}
