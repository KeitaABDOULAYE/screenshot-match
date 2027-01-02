import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { REVERSING_CONNECTIONS, reversingTopology, reversingWiringSchedule, type ReversingValues, type ReversingWire } from '@/lib/calc/reversing';

// Conductor identification, deliberately independent from the interface theme.
const COLORS: Record<ReversingWire['conductor'], string> = { L1: '#874322', L2: '#202938', L3: '#737373', PE: '#288447', C: '#874322', R: '#176bd1' };
const contact = (x: number, y: number, closed: boolean) => <g stroke="#0f1b46" strokeWidth={2} fill="none"><line x1={x} y1={y} x2={x} y2={y + 15} /><circle cx={x} cy={y + 15} r={2.5} /><line x1={x} y1={y + 15} x2={closed ? x : x - 12} y2={y + 35} /><circle cx={x} cy={y + 35} r={2.5} /><line x1={x} y1={y + 35} x2={x} y2={y + 50} /></g>;
export function ReversingEditor({ values: v, update, wiring, onViewChange }: { values: ReversingValues; update: (v: ReversingValues) => void; wiring: boolean; onViewChange: (w: boolean) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const t = reversingTopology(v), schedule = reversingWiringSchedule(v);
  const height = wiring ? 150 + Math.max(1, schedule.length) * 65 : 830;
  const download = () => {
    if (!svg.current) return;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg.current)], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `xynergix-inversion-${wiring ? 'borne-a-borne' : 'commande-puissance'}.svg`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/schemas-industriels">Démarrage direct conservé</Link></Button><Button disabled={!ready} onClick={download}>Télécharger le dessin SVG</Button></div>
    <Panel className="min-w-0">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><h2 className="font-semibold">{wiring ? 'Liaisons de l’inversion borne à borne' : 'Dessin de l’inversion de sens'}</h2><label className="text-sm">Représentation de l’inversion<select className="field-select mt-1" value={wiring ? 'cablage' : 'developpe'} onChange={e => onViewChange(e.target.value === 'cablage')}><option value="developpe">Commande et puissance</option><option value="cablage">Liaisons borne à borne</option></select></label></div>
      <p className="my-3 text-sm text-warning">Arrêter et attendre l’immobilisation avant de changer de sens. Aucun arrêt d’urgence ni verrouillage validé. Symboles simplifiés au repos, sans simulation électrique.</p>
      <p className="mb-3 text-sm text-muted-foreground">Croisements sans point : pas de jonction. PE séparé du retour de commande. Repères pédagogiques à remplacer d’après vos notices. Molette/pincement : zoom ; glisser : déplacement.</p>
      <TransformWrapper initialScale={0.65} minScale={0.2} maxScale={3} centerOnInit wheel={{ step: 0.08 }}>{({ zoomIn, zoomOut, resetTransform }) => <>
        <div className="mb-3 flex gap-2"><Button variant="outline" size="sm" onClick={() => zoomIn()}>Agrandir</Button><Button variant="outline" size="sm" onClick={() => zoomOut()}>Réduire</Button><Button variant="outline" size="sm" onClick={() => resetTransform()}>Recentrer</Button></div>
        <div className="overflow-hidden rounded-lg border bg-muted/30"><TransformComponent wrapperStyle={{ width: '100%', height: 540 }}>
          <svg ref={svg} xmlns="http://www.w3.org/2000/svg" width={1400} height={height} viewBox={`0 0 1400 ${height}`} role="img" aria-label={wiring ? 'Inversion de sens borne à borne' : 'Schéma industriel d’inversion de sens'} fontFamily="sans-serif" fontSize={13} fill="#0f1b46">
            <rect width={1400} height={height} fill="white" /><text x={25} y={30} fontSize={20} fontWeight="bold">XYNERGIX CI · Inversion de sens · {v.motorName.slice(0, 50)}</text>
            <text x={25} y={53}>Modèle pédagogique · notices et sécurité à vérifier · aucune simulation · aucun plan d’exécution</text>
            {wiring ? <>
              {schedule.map((w, i) => { const y = 95 + i * 65; return <g key={w.id} data-wire={w.id} data-connection={w.connection}>
                <title>{`${w.wireRef} · ${w.from} → ${w.to}`}</title><rect x={20} y={y - 22} width={530} height={44} fill="white" stroke="#ccd3de" /><rect x={830} y={y - 22} width={550} height={44} fill="white" stroke="#ccd3de" />
                <text x={30} y={y + 5} fontSize={12}>{w.fromLabel}</text><text x={840} y={y + 5} fontSize={12}>{w.toLabel}</text>
                <line x1={550} y1={y} x2={830} y2={y} stroke={COLORS[w.conductor]} strokeWidth={2} strokeDasharray={w.conductor === 'PE' ? '7 3' : undefined} />
                <text x={690} y={y - 8} textAnchor="middle">{w.wireRef} · {w.conductor}</text><text x={690} y={y + 19} textAnchor="middle" fontSize={10}>{w.documented ? 'Saisi · à vérifier' : 'Bornes à renseigner'}</text>
              </g>; })}{schedule.length === 0 && <text x={25} y={100}>Aucune liaison déclarée</text>}
            </> : <>
              <line x1={630} y1={70} x2={630} y2={740} stroke="#ccd3de" strokeDasharray="5 5" />
              <text x={25} y={78} fontWeight="bold">PUISSANCE · {v.voltage} V</text><text x={680} y={78} fontWeight="bold">COMMANDE INDÉPENDANTE · {v.commandVoltage} V {v.commandType === 'dc' ? 'CC' : 'CA'}</text>
              {t.wires.map(w => <polyline key={w.id} data-wire={w.id} data-connection={w.connection} points={w.points} fill="none" stroke={COLORS[w.conductor]} strokeWidth={2} strokeDasharray={w.conductor === 'PE' ? '7 3' : undefined}><title>{`${w.wireRef} · ${w.from} → ${w.to}`}</title></polyline>)}
              {(['L1', 'L2', 'L3'] as const).map((p, i) => { const x = 90 + i * 80; return <g key={p}>
                <text x={x} y={92} textAnchor="middle" fill={COLORS[p]}>{p}</text>{contact(x, 140, false)}{contact(x, 270, false)}{contact(390 + i * 80, 270, false)}
                {v.connections.motor && (v.connections.forwardPower || v.connections.reversePower) && <circle cx={x} cy={445} r={3} />}
                <rect x={x - 10} y={480} width={20} height={50} fill="white" stroke="#0f1b46" /><path d={`M${x - 5} 483 v20 h10 v22`} fill="none" stroke="#0f1b46" />
              </g>; })}
              <text x={290} y={165}>Q1 · protection</text><text x={80} y={260}>KM1 · sens 1</text><text x={380} y={260}>KM2 · sens 2</text>
              {v.mechanicalInterlock && <g><line x1={270} y1={295} x2={370} y2={295} stroke="#0f1b46" strokeDasharray="5 4" /><text x={290} y={325} fontSize={10}>Mécanique déclaré</text></g>}
              <text x={310} y={475}>KM2 : L1 ↔ L3</text><text x={285} y={508}>F1 · surcharge</text><text x={580} y={92} textAnchor="middle" fill={COLORS.PE}>PE</text>
              <circle cx={170} cy={650} r={90} fill="none" stroke="#0f1b46" strokeWidth={2} /><text x={170} y={650} textAnchor="middle" fontSize={24}>M 3~</text><text x={170} y={680} textAnchor="middle">M1 · {v.power} kW</text>
              <text x={1015} y={112}>{v.commandType === 'dc' ? '+ source' : 'Aller de source'}</text>{contact(990, 140, true)}<text x={1020} y={167}>S0 · arrêt NF</text>{contact(990, 230, true)}<text x={1020} y={257}>F1 · NF</text>
              {v.connections.thermal && <circle cx={990} cy={310} r={3} />}
              {([1, 2] as const).map(n => { const x = n === 1 ? 800 : 1180, other = n === 1 ? 2 : 1; return <g key={n}>
                {contact(x - 80, 350, false)}<text x={x - 115} y={340}>S{n} · NO</text>{contact(x + 80, 350, false)}<text x={x + 40} y={340}>KM{n} · NO</text>
                {(v.connections[`start${n}`] || v.connections[`hold${n}`]) && v.connections[`lock${n}`] && <circle cx={x} cy={450} r={3} />}
                {contact(x, 480, true)}<text x={x + 20} y={505}>KM{other} · NF</text><text x={x + 20} y={523}>Verrouillage</text>
                <rect x={x - 30} y={570} width={60} height={50} fill="white" stroke="#0f1b46" strokeWidth={2} /><path d={`M${x - 27} 617 L${x + 27} 573`} stroke="#0f1b46" />
                <text x={x - 55} y={570}>A1</text><text x={x - 55} y={625}>A2</text><text x={x + 40} y={600}>KM{n}</text>
              </g>; })}
              {v.connections.return1 && v.connections.return2 && <circle cx={990} cy={680} r={3} />}
              <text x={1010} y={717} fill={COLORS.R}>{v.commandType === 'dc' ? '0 V · retour' : 'Retour de source CA'}</text>
            </>}
            <text x={25} y={height - 48}>Arrêt avant changement de sens · verrouillages distincts à vérifier · PE ne traverse aucun contacteur</text>
            <text x={25} y={height - 25}>Bornes, sections, protections, couplage et compatibilité fabricant à documenter · PDF : vue actuelle jointe au rapport</text>
          </svg>
        </TransformComponent></div>
      </>}</TransformWrapper>
    </Panel>
    <Panel><h2 className="mb-3 font-semibold">Appareils et verrouillage mécanique</h2><p className="mb-4 text-sm text-muted-foreground">Valeurs moteur et sources initiales : exemples modifiables. Aucun appareil ni calibre recommandé automatiquement.</p>
      <div className="grid gap-3 sm:grid-cols-2">{([['motorName', 'Nom du moteur M1'], ['protection', 'Protection Q1 · notice'], ['contactor', 'Contacteur KM1 · notice'], ['reverseContactor', 'Contacteur KM2 · notice'], ['thermal', 'Relais F1 · notice'], ['reference', 'Références de l’étude'], ['interlockReference', 'Verrouillage mécanique · notice']] as const).map(([key, label]) => <label key={key} className="min-w-0 text-sm">{label}<Input maxLength={200} value={v[key]} onChange={e => update({ ...v, [key]: e.target.value })} /></label>)}</div>
      <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" checked={v.mechanicalInterlock} onChange={e => update({ ...v, mechanicalInterlock: e.target.checked })} />Verrouillage mécanique KM1/KM2 déclaré d’après notice</label><p className="mt-2 text-xs text-warning">Une déclaration ne garantit pas la compatibilité ni le montage réel. Les verrouillages électriques croisés ne remplacent pas le verrouillage mécanique.</p>
    </Panel>
    <Panel><h2 className="mb-3 font-semibold">Raccordements de l’inversion</h2><p className="mb-4 text-sm text-muted-foreground">Décochez pour retirer réellement les fils du dessin et du rapport, sans simuler un contact ouvert. Les appareils restent représentés.</p><div className="grid gap-3 sm:grid-cols-2">{REVERSING_CONNECTIONS.map(c => <label key={c.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.connections[c.key]} onChange={e => update({ ...v, connections: { ...v.connections, [c.key]: e.target.checked } })} />{c.label}</label>)}</div>{t.missing.length > 0 && <p role="alert" className="mt-4 text-sm text-warning">Liaisons retirées : {t.missing.map(c => c.label).join(', ')}.</p>}</Panel>
    <Panel><h2 className="mb-3 font-semibold">Repérage des bornes de l’inversion</h2><p className="mb-3 text-sm text-muted-foreground">Changer un nom ne change aucune connexion. Jonctions : nœuds pédagogiques, aucun bornier ajouté automatiquement.</p><details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm">Renseigner les repères constructeur</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">{t.terminals.map(key => <label key={key} className="min-w-0 text-xs">Borne {key}<Input maxLength={60} value={v.terminalLabels?.[key] ?? ''} onChange={e => update({ ...v, terminalLabels: { ...v.terminalLabels, [key]: e.target.value } })} /></label>)}</div></details>
      <p className="my-3 text-sm">Liaisons déclarées : {schedule.length}</p><div className="max-h-96 overflow-auto rounded-lg border"><table className="w-full min-w-[600px] text-left text-xs"><caption className="sr-only">Liste des fils de l’inversion de sens</caption><thead className="bg-muted"><tr>{['Fil', 'Conducteur', 'Départ', 'Arrivée', 'Repérage'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{schedule.map(w => <tr key={w.id} className="border-t"><td className="p-3 font-mono">{w.wireRef}</td><td className="p-3">{w.conductor}</td><td className="max-w-48 break-words p-3">{w.fromLabel}</td><td className="max-w-48 break-words p-3">{w.toLabel}</td><td className="p-3">{w.documented ? 'Saisi · à vérifier' : 'À renseigner'}</td></tr>)}</tbody></table></div>
    </Panel>
  </div>;
}
