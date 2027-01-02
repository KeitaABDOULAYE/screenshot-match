import { Link } from '@tanstack/react-router';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { schemaConnectionId, schemaEndpointLabel, schemaTopology, type SchemaValues } from '@/lib/calc/schema';

export function SchemaConnections({ values, filter }: { values: SchemaValues; filter: string }) {
  const topology = schemaTopology(values);
  const wires = topology.wires.filter(w => !filter || w.conductor === filter);
  return <Panel>
    <h2 className="text-lg font-semibold">Liste des liaisons de distribution</h2>
    <p className="mt-2 text-sm text-muted-foreground">Liste issue des mêmes raccordements que les dessins. Entrée, sortie et bus désignent des points logiques, pas des bornes constructeur. Aucun numéro de borne, longueur ou cheminement physique n’est inventé.</p>
    <nav aria-label="Conducteurs des liaisons" className="my-4 flex flex-wrap gap-2">{['', 'L1', 'L2', 'L3', 'N', 'PE'].map(c => <Button key={c} size="sm" variant={filter === c ? 'default' : 'outline'} asChild><Link to="/schemas" search={{fil:c || undefined}} aria-current={filter === c ? 'page' : undefined}>{c || 'Tous les conducteurs'}</Link></Button>)}</nav>
    <p role="status" className="mb-3 text-sm">{wires.length} liaison(s) affichée(s) sur {topology.wires.length}</p>
    {topology.issues.length > 0 && <div role="alert" className="mb-4 rounded-lg border p-3 text-sm"><h3 className="font-semibold">Raccordements à vérifier</h3><ul className="mt-2 list-disc space-y-1 pl-5">{topology.issues.map(issue => <li key={issue}>{issue}</li>)}</ul></div>}
    {!wires.length && <p className="text-sm">Aucune liaison pour ce conducteur dans la représentation actuelle.</p>}
    <ol className="grid gap-3 sm:grid-cols-2">{wires.map(w => <li key={schemaConnectionId(w)} className="min-w-0 rounded-lg border p-3" data-testid={`liaison-${schemaConnectionId(w)}`}>
      <p className="text-sm font-semibold text-primary">{w.conductor} · {schemaEndpointLabel(w.from)} → {schemaEndpointLabel(w.to)}</p>
      <p className="mt-2 break-all font-mono text-xs text-muted-foreground">Identifiant logique : {schemaConnectionId(w)}</p>
    </li>)}</ol>
    <p className="mt-4 text-xs text-muted-foreground">Le PE ne traverse ni Q0 ni les différentiels. Les bus N aval de chaque groupe restent séparés. Identifiants stables tant que les deux points et le conducteur ne changent pas ; aucun contrôle d’exécution ou de conformité.</p>
  </Panel>;
}