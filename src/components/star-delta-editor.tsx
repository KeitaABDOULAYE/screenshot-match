import { useRef } from 'react';
import { Link, useHydrated } from '@tanstack/react-router';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { STAR_DELTA_CONNECTIONS, starDeltaTopology, starDeltaWiringSchedule, type StarDeltaValues, type StarDeltaWire, type StarDeltaSymbol } from '@/lib/calc/star-delta';

// Electrical identification only; U2/V2/W2 do not imply real cable colors.
const COLORS: Record<StarDeltaWire['conductor'], string> = { L1: '#874322', L2: '#202938', L3: '#737373', U2: '#0f1b46', V2: '#0f1b46', W2: '#0f1b46', PE: '#288447', C: '#874322', R: '#176bd1' };
function SymbolDrawing({ symbol: s }: { symbol: StarDeltaSymbol }) {
  const { x, y } = s;
  return <g data-device={s.id} stroke="#0f1b46" strokeWidth={2} fill="none">
    <title>{`${s.id} · ${s.type === 'winding' ? 'Enroulement interne, pas un fil externe' : 'Symbole simplifié au repos'}`}</title>
    {s.type === 'no' || s.type === 'nf' ? <><line x1={x} y1={y} x2={x} y2={y + 15} /><circle cx={x} cy={y + 15} r={2.5} /><line x1={x} y1={y + 15} x2={s.type === 'nf' ? x : x - 12} y2={y + 35} /><circle cx={x} cy={y + 35} r={2.5} /><line x1={x} y1={y + 35} x2={x} y2={y + 50} /></> : s.type === 'winding' ? <><line x1={x} y1={y} x2={x} y2={y + 25} /><path d={`M${x} ${y + 25} c-25,0 -25,25 0,25 c-25,0 -25,25 0,25 c-25,0 -25,25 0,25 c-25,0 -25,25 0,25`} /><line x1={x} y1={y + 125} x2={x} y2={y + 170} /></> : <><rect x={x - (s.type === 'coil' ? 25 : 10)} y={y} width={s.type === 'coil' ? 50 : 20} height={50} fill="white" /><path d={s.type === 'coil' ? `M${x - 22} ${y + 47} L${x + 22} ${y + 3}` : `M${x - 5} ${y + 3} v20 h10 v22`} /></>}
    {s.label && <text x={x + (s.type === 'coil' ? 30 : 18)} y={y + 20} fontSize={12} fill="#0f1b46" stroke="none">{s.label}</text>}
    {s.type === 'coil' && <><text x={x - 45} y={y} fontSize={11} fill="#0f1b46" stroke="none">A1</text><text x={x - 45} y={y + 55} fontSize={11} fill="#0f1b46" stroke="none">A2</text></>}
  </g>;
}
export function StarDeltaEditor({ values: v, update, wiring, onViewChange }: { values: StarDeltaValues; update: (v: StarDeltaValues) => void; wiring: boolean; onViewChange: (w: boolean) => void }) {
  const ready = useHydrated(), svg = useRef<SVGSVGElement>(null);
  const t = starDeltaTopology(v), schedule = starDeltaWiringSchedule(v);
  const height = wiring ? 150 + Math.max(1, schedule.length) * 65 : 930;
  const download = () => {
    if (!svg.current) return;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg.current)], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `xynergix-etoile-triangle-${wiring ? 'borne-a-borne' : 'commande-puissance'}.svg`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/schemas-industriels">Démarrage direct conservé</Link></Button><Button variant="outline" asChild><Link to="/schemas-inversion">Inversion de sens conservée</Link></Button><Button disabled={!ready} onClick={download}>Télécharger le dessin SVG</Button></div>
    <Panel className="min-w-0">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><h2 className="font-semibold">{wiring ? 'Liaisons étoile-triangle borne à borne' : 'Dessin du démarrage étoile-triangle'}</h2><label className="text-sm">Représentation étoile-triangle<select className="field-select mt-1" value={wiring ? 'cablage' : 'developpe'} onChange={e => onViewChange(e.target.value === 'cablage')}><option value="developpe">Commande et puissance</option><option value="cablage">Liaisons borne à borne</option></select></label></div>
      <p className="my-3 text-sm text-warning">Modèle à transition ouverte : KM2 et KM3 ne doivent jamais fermer ensemble. Six bornes accessibles, plaque moteur, temporisateur spécifique et verrouillages à vérifier. Aucune simulation ni autorisation de mise en service.</p>
      <p className="mb-3 text-sm text-muted-foreground">Symboles au repos ; enroulements internes distincts des fils externes. Croisements sans point : pas de connexion. Molette/pincement : zoom ; glisser : déplacement.</p>
      <TransformWrapper initialScale={0.6} minScale={0.2} maxScale={3} centerOnInit wheel={{ step: 0.08 }}>{({ zoomIn, zoomOut, resetTransform }) => <>
        <div className="mb-3 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => zoomIn()}>Agrandir</Button><Button variant="outline" size="sm" onClick={() => zoomOut()}>Réduire</Button><Button variant="outline" size="sm" onClick={() => resetTransform()}>Recentrer</Button></div>
        <div className="overflow-hidden rounded-lg border bg-muted/30"><TransformComponent wrapperStyle={{ width: '100%', height: 570 }}>
          <svg ref={svg} xmlns="http://www.w3.org/2000/svg" width={1530} height={height} viewBox={`0 0 1530 ${height}`} role="img" aria-label={wiring ? 'Étoile-triangle borne à borne' : 'Schéma industriel étoile-triangle'} fontFamily="sans-serif" fontSize={13} fill="#0f1b46">
            <rect width={1530} height={height} fill="white" /><text x={25} y={28} fontSize={20} fontWeight="bold">XYNERGIX CI · Étoile-triangle · {v.motorName.slice(0, 50)}</text><text x={25} y={51}>Pédagogique · six bornes moteur et transition ouverte à vérifier · aucune simulation · aucun plan d’exécution</text>
            {wiring ? <>{schedule.map((w, i) => { const y = 95 + i * 65; return <g key={w.id} data-wire={w.id} data-connection={w.connection}>
              <title>{`${w.wireRef} · ${w.from} → ${w.to}`}</title><rect x={20} y={y - 22} width={590} height={44} fill="white" stroke="#ccd3de" /><rect x={910} y={y - 22} width={590} height={44} fill="white" stroke="#ccd3de" />
              <text x={30} y={y + 5} fontSize={12}>{w.fromLabel}</text><text x={920} y={y + 5} fontSize={12}>{w.toLabel}</text><line x1={610} y1={y} x2={910} y2={y} stroke={COLORS[w.conductor]} strokeWidth={2} strokeDasharray={w.conductor === 'PE' ? '7 3' : undefined} /><text x={760} y={y - 8} textAnchor="middle">{w.wireRef} · {w.conductor}</text><text x={760} y={y + 19} textAnchor="middle" fontSize={10}>{w.documented ? 'Saisi · à vérifier' : 'Bornes à renseigner'}</text>
            </g>; })}{schedule.length === 0 && <text x={25} y={100}>Aucune liaison déclarée</text>}</> : <>
              <line x1={745} y1={65} x2={745} y2={850} stroke="#ccd3de" strokeDasharray="5 5" /><text x={25} y={76} fontWeight="bold">PUISSANCE · {v.voltage} V · F1 en ligne</text><text x={780} y={76} fontWeight="bold">COMMANDE INDÉPENDANTE · {v.commandVoltage} V {v.commandType === 'dc' ? 'CC' : 'CA'}</text>
              <rect x={45} y={395} width={300} height={195} rx={10} fill="none" stroke="#0f1b46" strokeDasharray="5 4" /><text x={365} y={535}>M1 · 3 enroulements</text><text x={365} y={555}>Pas de barrettes fixes supposées</text>
              {t.wires.map(w => <polyline key={w.id} data-wire={w.id} data-connection={w.connection} points={w.points} fill="none" stroke={COLORS[w.conductor]} strokeWidth={2} strokeDasharray={w.conductor === 'PE' ? '7 3' : undefined}><title>{`${w.wireRef} · ${w.from} → ${w.to}`}</title></polyline>)}
              {t.symbols.map(s => <SymbolDrawing key={s.id} symbol={s} />)}
              {t.junctions.map(j => { const [x, y] = j.point.split(',').map(Number); return <circle key={j.id} data-junction={j.id} cx={x} cy={y} r={3} fill="#0f1b46" />; })}
              {(['L1', 'L2', 'L3'] as const).map((p, i) => <text key={p} x={90 + i * 100} y={86} textAnchor="middle" fill={COLORS[p]}>{p}</text>)}
              <text x={700} y={86} textAnchor="middle" fill={COLORS.PE}>PE</text><text x={70} y={605}>U2</text><text x={170} y={605}>V2</text><text x={270} y={605}>W2</text><text x={80} y={815}>Point étoile ≠ N et ≠ PE</text>
              <text x={780} y={815}>KT1 : étoile {v.starTime === null ? 'à renseigner' : `${v.starTime} s`} · temps mort {v.deadTime === null ? 'à renseigner' : `${v.deadTime} s`}</text><text x={780} y={835}>KT1 doit ouvrir KM2 avant de commander KM3 · aucune animation des états</text>
              {v.mechanicalInterlock && <text x={780} y={855}>Verrouillage mécanique KM2/KM3 déclaré : à vérifier</text>}
            </>}
            <text x={25} y={height - 47}>KM1 ligne · KM2 étoile · KM3 triangle · PE séparé du retour de commande · U2/V2/W2 ne sont pas des couleurs de câble</text><text x={25} y={height - 25}>Protections, réglages, compatibilité, sécurité et repères fabricant à vérifier · PDF : vue actuelle jointe au rapport</text>
          </svg>
        </TransformComponent></div>
      </>}</TransformWrapper>
    </Panel>
    <Panel><h2 className="mb-3 font-semibold">Plaque moteur et transition ouverte</h2><p className="mb-4 text-sm text-muted-foreground">Ne recopiez pas automatiquement la tension étoile de plaque. Le fonctionnement final doit être possible en triangle à la tension réseau. Aucun temps prérempli ni recommandé.</p>
      <div className="grid gap-3 sm:grid-cols-2"><label className="min-w-0 text-sm">Six bornes moteur accessibles<select className="field-select" value={v.sixTerminals} onChange={e => update({ ...v, sixTerminals: e.target.value as StarDeltaValues['sixTerminals'] })}><option value="unknown">À vérifier sur le moteur</option><option value="yes">Oui · déclaré d’après notice</option><option value="no">Non · incompatible avec ce modèle</option></select></label>
        {([['deltaVoltage', 'Tension triangle de plaque (V)'], ['starTime', 'Durée étoile déclarée (s)'], ['deadTime', 'Temps mort déclaré (s)']] as const).map(([key, label]) => <label key={key} className="min-w-0 text-sm">{label}<Input type="number" inputMode="decimal" step="any" value={v[key] !== null && Number.isFinite(v[key]) ? v[key] : ''} onChange={e => update({ ...v, [key]: e.target.value === '' ? null : Number(e.target.value) })} /></label>)}
      </div>
      <p className="mt-3 text-xs text-warning">Les durées doivent être définies à partir de l’accélération réelle, des notices et des temps de contacteurs. Le temps mort et les verrouillages sont des protections distinctes ; aucune garantie automatique.</p>
    </Panel>
    <Panel><h2 className="mb-3 font-semibold">Appareils et notices étoile-triangle</h2><p className="mb-4 text-sm text-muted-foreground">Moteur et sources initiaux : exemples modifiables. F1 est représenté en ligne ; aucun réglage ni calibre déduit.</p>
      <div className="grid gap-3 sm:grid-cols-2">{([['motorName', 'Nom du moteur M1'], ['motorReference', 'Plaque et notice moteur M1'], ['protection', 'Protection Q1 · notice'], ['contactor', 'Contacteur KM1 ligne · notice'], ['starContactor', 'Contacteur KM2 étoile · notice'], ['deltaContactor', 'Contacteur KM3 triangle · notice'], ['thermal', 'Relais F1 en ligne · notice'], ['timerReference', 'Temporisateur KT1 étoile-triangle · notice'], ['interlockReference', 'Verrouillage mécanique KM2/KM3 · notice'], ['reference', 'Références de l’étude']] as const).map(([key, label]) => <label key={key} className="min-w-0 text-sm">{label}<Input maxLength={200} value={v[key]} onChange={e => update({ ...v, [key]: e.target.value })} /></label>)}</div>
      <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" checked={v.mechanicalInterlock} onChange={e => update({ ...v, mechanicalInterlock: e.target.checked })} />Verrouillage mécanique KM2/KM3 déclaré d’après notice</label>
    </Panel>
    <Panel><h2 className="mb-3 font-semibold">Raccordements étoile-triangle</h2><p className="mb-4 text-sm text-muted-foreground">Décochez pour retirer les fils du dessin et du rapport. Cela ne simule ni un contact ouvert ni une étape de démarrage ; les appareils restent représentés.</p><div className="grid gap-3 sm:grid-cols-2">{STAR_DELTA_CONNECTIONS.map(c => <label key={c.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.connections[c.key]} onChange={e => update({ ...v, connections: { ...v.connections, [c.key]: e.target.checked } })} />{c.label}</label>)}</div>{t.missing.length > 0 && <p role="alert" className="mt-4 text-sm text-warning">Liaisons retirées : {t.missing.map(c => c.label).join(', ')}.</p>}</Panel>
    <Panel><h2 className="mb-3 font-semibold">Repères et fils étoile-triangle</h2><p className="mb-3 text-sm text-muted-foreground">Un nom saisi ne change aucune connexion. U1/V1/W1/U2/V2/W2 sont des repères pédagogiques à confronter aux bornes constructeur.</p><details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm">Renseigner les repères constructeur</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">{t.terminals.map(key => <label key={key} className="min-w-0 text-xs">Borne {key}<Input maxLength={60} value={v.terminalLabels?.[key] ?? ''} onChange={e => update({ ...v, terminalLabels: { ...v.terminalLabels, [key]: e.target.value } })} /></label>)}</div></details>
      <p className="my-3 text-sm">Liaisons déclarées : {schedule.length}</p><div className="max-h-96 overflow-auto rounded-lg border"><table className="w-full min-w-[600px] text-left text-xs"><caption className="sr-only">Liste des fils étoile-triangle</caption><thead className="bg-muted"><tr>{['Fil', 'Conducteur', 'Départ', 'Arrivée', 'Repérage'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{schedule.map(w => <tr key={w.id} className="border-t"><td className="p-3 font-mono">{w.wireRef}</td><td className="p-3">{w.conductor}</td><td className="max-w-48 break-words p-3">{w.fromLabel}</td><td className="max-w-48 break-words p-3">{w.toLabel}</td><td className="p-3">{w.documented ? 'Saisi · à vérifier' : 'À renseigner'}</td></tr>)}</tbody></table></div>
    </Panel>
  </div>;
}
