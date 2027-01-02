import { Link } from '@tanstack/react-router';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { schemaConnectionId, schemaEndpointLabel, schemaTopology, schemaWiringSchedule, type SchemaValues } from '@/lib/calc/schema';

export function SchemaConnections({ values, filter, onChange }: { values: SchemaValues; filter: string; onChange: (values: SchemaValues) => void }) {
  const topology = schemaTopology(values);
  const schedule = schemaWiringSchedule(values);
  const wires = schedule.filter(w => !filter || w.conductor === filter);
  const endpoints = [...new Set(wires.flatMap(w => [w.from, w.to]))];
  return <Panel>
    <h2 className="text-lg font-semibold">Liste des liaisons de distribution</h2>
    <p className="mt-2 text-sm text-muted-foreground">Liste issue des mêmes raccordements que les dessins. Entrée, sortie et bus désignent des points logiques, pas des bornes constructeur. Aucun numéro de borne, longueur ou cheminement physique n’est inventé.</p>
    <nav aria-label="Conducteurs des liaisons" className="my-4 flex flex-wrap gap-2">{['', 'L1', 'L2', 'L3', 'N', 'PE'].map(c => <Button key={c} size="sm" variant={filter === c ? 'default' : 'outline'} asChild><Link to="/schemas" search={{fil:c || undefined}} aria-current={filter === c ? 'page' : undefined}>{c || 'Tous les conducteurs'}</Link></Button>)}</nav>
    <p role="status" className="mb-3 text-sm">{wires.length} liaison(s) affichée(s) sur {topology.wires.length}</p>
    <details className="mb-4 rounded-lg border p-4">
      <summary className="cursor-pointer font-semibold">Repérage des bornes d’après les notices</summary>
      <p className="my-3 text-sm text-muted-foreground">Saisissez les repères réels, sans valeurs proposées. Une borne partagée conserve un seul libellé pour toutes ses liaisons. Le filtre limite les points affichés ; retirer une liaison masque ses points inutilisés mais conserve la saisie pour son rétablissement. Les saisies restent dans ce brouillon ; rechargez uniquement après sauvegarde PRO.</p>
      <label className="text-sm">Notice de repérage<Input maxLength={200} value={values.terminalReference ?? ''} onChange={e => onChange({...values, terminalReference:e.target.value})} /></label>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{endpoints.map(point => <label key={point} className="min-w-0 text-sm">{`Repère ${schemaEndpointLabel(point)}`}<Input aria-label={`Repère ${schemaEndpointLabel(point)}`} maxLength={60} value={values.terminalLabels?.[point] ?? ''} onChange={e => onChange({...values, terminalLabels:{...values.terminalLabels,[point]:e.target.value}})} /><span className="mt-1 block break-all font-mono text-xs text-muted-foreground">{point}</span></label>)}</div>
    </details>
    <p className="mb-3 text-sm text-muted-foreground">{schedule.filter(w => w.documented).length} liaison(s) avec deux repères saisis sur {schedule.length} · repères non vérifiés ; notice {values.terminalReference?.trim() ? 'renseignée' : 'à renseigner'}.</p>
    {topology.issues.length > 0 && <div role="alert" className="mb-4 rounded-lg border p-3 text-sm"><h3 className="font-semibold">Raccordements à vérifier</h3><ul className="mt-2 list-disc space-y-1 pl-5">{topology.issues.map(issue => <li key={issue}>{issue}</li>)}</ul></div>}
    {!wires.length && <p className="text-sm">Aucune liaison pour ce conducteur dans la représentation actuelle.</p>}
    <ol className="grid gap-3 sm:grid-cols-2">{wires.map(w => <li key={schemaConnectionId(w)} className="min-w-0 rounded-lg border p-3" data-testid={`liaison-${schemaConnectionId(w)}`}>
      <p className="text-sm font-semibold text-primary">{w.conductor} · {schemaEndpointLabel(w.from)} → {schemaEndpointLabel(w.to)}</p>
      <p className="mt-2 break-all font-mono text-xs text-muted-foreground">Identifiant logique : {schemaConnectionId(w)}</p>
      <p className="mt-2 break-words text-sm">Repérage : {w.fromLabel} → {w.toLabel}</p>
      <p className="mt-1 text-xs text-muted-foreground">{w.documented ? 'Deux repères saisis, à vérifier sur les notices.' : 'Repérage incomplet : points logiques pour les valeurs absentes.'}</p>
    </li>)}</ol>
    <p className="mt-4 text-xs text-muted-foreground">Le PE ne traverse ni Q0 ni les différentiels. Les bus N aval de chaque groupe restent séparés. Identifiants stables tant que les deux points et le conducteur ne changent pas ; aucun contrôle d’exécution ou de conformité.</p>
  </Panel>;
}