import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Download } from 'lucide-react';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { INDUSTRIAL_CONNECTIONS, industrialTopology, type IndustrialValues, type IndustrialWire } from '@/lib/calc/industrial';

// Electrical conductor colors are identification, not UI theme colors.
const COLORS: Record<IndustrialWire['conductor'], string> = { L1: '#874322', L2: '#202938', L3: '#737373', PE: '#288447', C: '#874322', R: '#176bd1' };
export function IndustrialEditor({ values: v, update }: { values: IndustrialValues; update: (v: IndustrialValues) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const { wires, missing } = industrialTopology(v);
  const download = () => {
    if (!svg.current) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg.current)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'xynergix-demarrage-direct.svg';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  const contact = (x: number, y: number, closed: boolean) => <g stroke="#0f1b46" strokeWidth={2} fill="none"><line x1={x} y1={y} x2={x} y2={y + 15} /><circle cx={x} cy={y + 15} r={2.5} /><line x1={x} y1={y + 15} x2={closed ? x : x - 12} y2={y + 35} /><circle cx={x} cy={y + 35} r={2.5} /><line x1={x} y1={y + 35} x2={x} y2={y + 50} /></g>;
  return <div className="space-y-5">
    <div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/schemas">Retour aux schémas de distribution</Link></Button><Button disabled={!ready} onClick={download}><Download /> Télécharger le dessin SVG</Button></div>
    <Panel className="min-w-0">
      <h2 className="font-semibold">Dessin de commande et de puissance</h2>
      <p className="my-3 text-sm text-muted-foreground">Symboles simplifiés au repos. Les points matérialisent des jonctions ; commande et puissance ne sont pas reliées électriquement. Molette/pincement : zoom ; glisser : déplacement.</p>
      <TransformWrapper initialScale={0.7} minScale={0.25} maxScale={3} centerOnInit wheel={{ step: 0.08 }}>{({ zoomIn, zoomOut, resetTransform }) => <>
        <div className="mb-3 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => zoomIn()}>Agrandir</Button><Button variant="outline" size="sm" onClick={() => zoomOut()}>Réduire</Button><Button variant="outline" size="sm" onClick={() => resetTransform()}>Recentrer</Button></div>
        <div className="overflow-hidden rounded-lg border bg-muted/30"><TransformComponent wrapperStyle={{ width: '100%', height: 520 }}>
          <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 720" width={1100} height={720} role="img" aria-label="Schéma industriel de démarrage direct" fontFamily="sans-serif" fontSize={13} fill="#0f1b46">
            <rect width={1100} height={720} fill="white" />
            <text x={25} y={28} fontSize={18} fontWeight="bold">XYNERGIX CI · Démarrage direct · {v.motorName.slice(0, 50)}</text>
            <text x={25} y={50}>Exemple pédagogique · raccordements déclarés · à vérifier avant réalisation</text>
            <line x1={495} y1={70} x2={495} y2={630} stroke="#ccd3de" strokeDasharray="5 5" />
            <text x={25} y={78} fontWeight="bold">PUISSANCE · {v.voltage} V entre phases</text>
            <text x={535} y={78} fontWeight="bold">COMMANDE INDÉPENDANTE · {v.commandVoltage} V {v.commandType === 'dc' ? 'CC' : 'CA'}</text>
            {wires.map(w => <polyline key={w.id} data-wire={w.id} data-connection={w.connection} points={w.points} fill="none" stroke={COLORS[w.conductor]} strokeWidth={2} strokeDasharray={w.conductor === 'PE' ? '7 3' : undefined}><title>{w.from} → {w.to}</title></polyline>)}
            {(['L1', 'L2', 'L3'] as const).map((phase, i) => { const x = 100 + i * 70; return <g key={phase}>
              <text x={x} y={92} textAnchor="middle" fill={COLORS[phase]}>{phase}</text>
              {contact(x, 140, false)}{contact(x, 250, false)}
              <rect x={x - 10} y={360} width={20} height={50} fill="white" stroke="#0f1b46" strokeWidth={2} /><path d={`M${x - 5} 363 v20 h10 v22`} fill="none" stroke="#0f1b46" />
            </g>; })}
            <rect x={76} y={134} width={190} height={62} fill="none" stroke="#0f1b46" strokeDasharray="4 3" />
            <rect x={76} y={244} width={190} height={62} fill="none" stroke="#0f1b46" strokeDasharray="4 3" />
            <rect x={76} y={354} width={190} height={62} fill="none" stroke="#0f1b46" strokeDasharray="4 3" />
            <text x={280} y={170}>Q1 · protection</text><text x={280} y={280}>KM1 · contacteur</text><text x={280} y={390}>F1 · surcharge</text>
            <text x={350} y={92} textAnchor="middle" fill={COLORS.PE}>PE</text>
            <circle cx={170} cy={540} r={90} fill="none" stroke="#0f1b46" strokeWidth={2} /><text x={170} y={546} textAnchor="middle" fontSize={24}>M 3~</text>
            <text x={170} y={596} textAnchor="middle">M1 · {v.power} kW</text>
            <text x={170} y={648} textAnchor="middle">Couplage selon plaque · PE à la carcasse</text>
            <text x={700} y={112}>{v.commandType === 'dc' ? '+ source' : 'Aller de source'}</text>
            {contact(680, 140, true)}<text x={710} y={167}>S0 · arrêt NF</text>
            {contact(680, 230, true)}<text x={710} y={257}>F1 · auxiliaire NF</text>
            {contact(590, 350, false)}<text x={535} y={376}>S1</text><text x={535} y={395}>NO</text>
            {contact(800, 350, false)}<text x={825} y={376}>KM1 · auxiliaire NO</text><text x={825} y={395}>Auto-maintien</text>
            {v.connections.thermal && (v.connections.start || v.connections.hold) && <circle cx={680} cy={320} r={3} fill={COLORS.C} />}
            {v.connections.coil && (v.connections.start || v.connections.hold) && <circle cx={680} cy={430} r={3} fill={COLORS.C} />}
            <rect x={650} y={470} width={60} height={50} fill="white" stroke="#0f1b46" strokeWidth={2} /><path d="M653 517 L707 473" stroke="#0f1b46" />
            <text x={720} y={492}>KM1 · bobine</text><text x={625} y={470}>A1</text><text x={625} y={527}>A2</text>
            <text x={700} y={575} fill={COLORS.R}>{v.commandType === 'dc' ? '0 V · retour de source' : 'Retour de source CA'}</text>
            <text x={535} y={618}>S0 et F1 fermés au repos ; S1 et KM1 auxiliaire ouverts</text>
            <text x={25} y={684}>Aucun circuit d’arrêt d’urgence validé · protection de commande à définir · pas de simulation électrique</text>
            <text x={25} y={705}>PE distinct du retour de commande · A1/A2 et autres repères pédagogiques à vérifier dans les notices</text>
          </svg>
        </TransformComponent></div>
      </>}</TransformWrapper>
    </Panel>
    <Panel>
      <h2 className="mb-3 font-semibold">Caractéristiques et notices</h2>
      <p className="mb-4 text-sm text-muted-foreground">Les données initiales du moteur et des sources sont des exemples modifiables. Aucun appareil ni calibre n’est recommandé automatiquement.</p>
      <div className="grid gap-4 sm:grid-cols-2">{([
        ['motorName', 'Nom du moteur M1'], ['protection', 'Protection Q1 · caractéristiques / notice'], ['contactor', 'Contacteur KM1 · bobine / caractéristiques / notice'], ['thermal', 'Relais F1 · plage / réglage / notice'], ['reference', 'Références de l’étude'],
      ] as const).map(([key, label]) => <label key={key} className="text-sm">{label}<Input value={v[key]} maxLength={200} onChange={e => update({ ...v, [key]: e.target.value })} /></label>)}</div>
    </Panel>
    <Panel>
      <h2 className="mb-3 font-semibold">Raccordements du modèle</h2>
      <p className="mb-4 text-sm text-muted-foreground">Décochez une liaison pour la retirer réellement du dessin et du rapport. Cela ne représente pas la position ouverte ou fermée d’un contact. Les composants restent dans le modèle.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{INDUSTRIAL_CONNECTIONS.map(c => <label key={c.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.connections[c.key]} onChange={e => update({ ...v, connections: { ...v.connections, [c.key]: e.target.checked } })} />{c.label}</label>)}</div>
      {missing.length > 0 && <p role="alert" className="mt-4 text-sm text-warning">Liaisons retirées : {missing.map(c => c.label).join(', ')}.</p>}
    </Panel>
  </div>;
}