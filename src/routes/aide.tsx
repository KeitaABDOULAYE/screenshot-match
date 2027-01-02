import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PageHeader, Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { HELP_CATEGORIES, HELP_FAQ, HELP_TOPICS, filterHelp } from '@/lib/help';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/aide')({
  validateSearch: z.object({ sujet: z.string().optional(), q: z.string().optional(), cat: z.string().optional() }),
  head: () => seo('Aide et guides d’utilisation', 'Découvrir XYNERGIX CI : guides des calculs, schémas, coffrets, projets, générateur, bibliothèque, formation et réponses aux difficultés courantes.'),
  component: Page,
});
function Page() {
  const { sujet, q, cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const topic = HELP_TOPICS.find(t => t.id === sujet);
  const topics = filterHelp(q, cat);
  return <div>
    <PageHeader eyebrow="Accompagnement · Gratuit" title="AIDE" description="Comprendre les outils, suivre un guide et résoudre les difficultés courantes. Aucun compte n’est nécessaire pour consulter l’aide." />
    {sujet ? topic ? <>
      <Button variant="outline" className="mb-5" asChild><Link to="/aide" search={{ q, cat }}><ArrowLeft /> Tous les guides</Link></Button>
      <Panel>
        <p className="text-xs font-semibold uppercase tracking-wide text-cyan-deep">Guide d’utilisation</p>
        <h2 className="mt-2 text-xl font-bold">{topic.title}</h2>
        <p className="mt-3 text-sm text-muted-foreground">{topic.intro}</p>
        <h3 className="mt-6 font-semibold">Pas à pas</h3>
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm">{topic.steps.map(s => <li key={s} className="pl-1">{s}</li>)}</ol>
        <div className="mt-6 rounded-lg border border-primary/25 bg-primary/5 p-4"><h3 className="font-semibold">À vérifier avant de poursuivre</h3><p className="mt-2 text-sm">{topic.caution}</p></div>
        <h3 className="mt-6 font-semibold">En cas de difficulté</h3><p className="mt-2 text-sm text-muted-foreground">{topic.troubleshooting}</p>
        <Button className="mt-6" asChild><Link to={topic.tool}>Ouvrir l’outil associé <ArrowRight /></Link></Button>
      </Panel>
      <p className="mt-4 text-xs text-muted-foreground">L’aide ne copie pas vos saisies. Enregistrez votre travail avant de quitter un outil ; le retour depuis un guide n’en restaure pas un brouillon non enregistré.</p>
    </> : <Panel><h2 className="text-xl font-semibold">Guide introuvable</h2><p className="my-3 text-sm">Ce sujet n’existe pas dans l’aide actuelle.</p><Button asChild><Link to="/aide" search={{}}>Voir tous les guides</Link></Button></Panel> : <>
      <Panel className="mb-5"><h2 className="text-lg font-semibold">Par où commencer ?</h2><p className="mt-2 text-sm text-muted-foreground">Choisissez un guide ci-dessous. Dans un outil, « Aide sur cet écran » ouvre l’explication correspondante dans un autre onglet pour conserver votre saisie à l’écran.</p><div className="mt-3 flex flex-wrap gap-3"><Button asChild><Link to="/aide" search={{ sujet: 'bienvenue' }}>Découvrir l’application</Link></Button><Button variant="outline" asChild><Link to="/aide" search={{ sujet: 'offre' }}>Gratuit et PRO</Link></Button></div></Panel>
      <form className="mb-4 flex flex-col gap-2 sm:flex-row" onSubmit={e => { e.preventDefault(); const form = new FormData(e.currentTarget); const value = String(form.get('q') ?? '').trim(); void navigate({ to: '/aide', search: { q: value || undefined, cat } }); }}>
        <Input key={q ?? ''} type="search" name="q" aria-label="Rechercher dans l’aide" defaultValue={q ?? ''} maxLength={120} placeholder="Un outil, un problème, une notion…" className="bg-card sm:max-w-lg" />
        <Button type="submit">Rechercher</Button><Button variant="outline" asChild><Link to="/aide" search={{}}>Réinitialiser</Link></Button>
      </form>
      <nav aria-label="Catégories de l’aide" className="mb-5 flex flex-wrap gap-2">{[{ id: '', title: 'Tous les guides' }, ...HELP_CATEGORIES].map(c => <Button key={c.id} variant={(cat ?? '') === c.id ? 'default' : 'outline'} asChild><Link to="/aide" search={{ q, cat: c.id || undefined }} aria-current={(cat ?? '') === c.id ? 'page' : undefined}>{c.title}</Link></Button>)}</nav>
      <p role="status" className="mb-3 text-sm text-muted-foreground">{topics.length} guide(s) trouvé(s)</p>
      {topics.length ? <ul className="grid gap-4 md:grid-cols-2">{topics.map(t => <li key={t.id}><Link to="/aide" search={{ sujet: t.id, q, cat }} className="flex h-full flex-col rounded-xl border bg-card p-5 shadow-card transition-colors hover:border-primary"><h2 className="font-semibold">{t.title}</h2><p className="mt-2 flex-1 text-sm text-muted-foreground">{t.intro}</p><span className="mt-4 text-sm font-semibold text-primary">Lire le guide <ArrowRight className="inline size-4" /></span></Link></li>)}</ul> : <Panel><h2 className="font-semibold">Aucun guide ne correspond</h2><p className="mt-2 text-sm text-muted-foreground">Essayez un terme plus court ou retirez le filtre de catégorie.</p></Panel>}
      <section className="mt-8" aria-label="Foire aux questions"><h2 className="mb-4 text-xl font-bold">Questions fréquentes</h2><div className="space-y-3">{HELP_FAQ.map(f => <details key={f.question} className="rounded-xl border bg-card p-4"><summary className="cursor-pointer text-sm font-semibold">{f.question}</summary><p className="mt-3 text-sm text-muted-foreground">{f.answer}</p></details>)}</div></section>
    </>}
  </div>;
}
