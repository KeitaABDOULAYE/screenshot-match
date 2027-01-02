import { forwardRef } from 'react';
import { schemaTopology, type Conductor, type SchemaValues } from '@/lib/calc/schema';

// Engineering conductor identification, deliberately independent from UI theme.
const COLORS: Record<Conductor, string> = { L1: '#874322', L2: '#202938', L3: '#737373', N: '#176bd1', PE: '#288447' };
export const SchemaDrawing = forwardRef<SVGSVGElement, { values: SchemaValues; multi: boolean }>(function SchemaDrawing({ values: v, multi }, ref) {
  const width = Math.max(780, v.circuits.length * 240 + 160);
  const { phases } = schemaTopology(v);
  const conductors: Conductor[] = [...phases, 'N'];
  const busY = (c: Conductor) => c === 'PE' ? 334 : 260 + conductors.indexOf(c) * 18;
  const wire = (points: string, c: Conductor, key?: string) => <polyline key={key} points={points} fill="none" stroke={COLORS[c]} strokeWidth={2} strokeDasharray={c === 'PE' ? '7 3' : undefined} />;
  const pole = (x: number, y: number, c: Conductor) => <g key={c} stroke={COLORS[c]} strokeWidth={2} fill="none"><line x1={x} y1={y} x2={x} y2={y + 15} /><line x1={x} y1={y + 15} x2={x - 9} y2={y + 31} /><line x1={x} y1={y + 31} x2={x} y2={y + 44} /></g>;
  return <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} 690`} width={width} height={690} role="img" aria-label={multi ? 'Schéma multifilaire du tableau' : 'Schéma unifilaire du tableau'} fontFamily="sans-serif" fontSize={12} fill="#0f1b46">
    <rect width={width} height={690} fill="white" />
    <text x={30} y={26} fontSize={16} fontWeight="bold">XYNERGIX CI · {multi ? 'Schéma multifilaire' : 'Schéma unifilaire'}</text>
    <text x={30} y={48}>Exemple de distribution · caractéristiques saisies · à vérifier avant réalisation</text>
    {multi ? <>
      <text x={30} y={74}>Arrivée {v.system === 'tri' ? '3P + N' : '1P + N'}</text>
      {conductors.map((c, i) => { const x = 70 + i * 30; return <g key={c}>
        <text x={x} y={94} textAnchor="middle" fill={COLORS[c]}>{c}</text>
        {wire(`${x},98 ${x},110`, c)}{pole(x, 110, c)}{wire(`${x},154 ${x},172`, c)}{pole(x, 172, c)}
        {wire(`${x},216 ${x},${busY(c)} ${width - 40},${busY(c)}`, c)}
      </g>; })}
      <rect x={48} y={106} width={conductors.length * 30 + 15} height={52} rx={4} fill="none" stroke="#0f1b46" strokeDasharray="4 3" />
      <rect x={48} y={168} width={conductors.length * 30 + 15} height={52} rx={4} fill="none" stroke="#0f1b46" strokeDasharray="4 3" />
      <text x={conductors.length * 30 + 85} y={134}>Q0 · {v.general} A · {v.system === 'tri' ? '4P' : '2P'}</text>
      <text x={conductors.length * 30 + 85} y={195}>ID0 · {v.rcdRating} A / {v.rcd} mA · type {v.rcdType}</text>
    </> : <>
      <text x={70} y={80}>Arrivée {v.system === 'tri' ? '3P + N' : '1P + N'}</text>
      {wire('100,88 100,110', 'L1')}{pole(100, 110, 'L1')}{wire('100,154 100,172', 'L1')}{pole(100, 172, 'L1')}
      {wire(`100,216 100,260 ${width - 40},260`, 'L1')}
      <text x={135} y={136}>Q0 · {v.general} A</text><text x={135} y={195}>ID0 · {v.rcdRating} A / {v.rcd} mA · type {v.rcdType}</text>
      <text x={135} y={243}>L + N regroupés dans une liaison unifilaire ; PE séparé</text>
    </>}
    {wire(`40,310 40,334 ${width - 40},334`, 'PE')}
    <text x={30} y={297} fill={COLORS.PE}>Borne PE</text>
    {v.circuits.map((c, i) => { const x = 240 + i * 240; const active = c.connected.phase || c.connected.neutral; return <g key={c.id}>
      <title>{`${c.id} · ${c.name} · ${c.reference || 'Référence à renseigner'} · ${c.equipment}`}</title>
      {multi ? <>
        {c.connected.phase && <>{wire(`${x},${busY(c.phase)} ${x},390`, c.phase)}<circle cx={x} cy={busY(c.phase)} r={3} fill={COLORS[c.phase]} />{wire(`${x},434 ${x},545`, c.phase)}</>}
        {c.connected.neutral && <>{wire(`${x + 30},${busY('N')} ${x + 30},390`, 'N')}<circle cx={x + 30} cy={busY('N')} r={3} fill={COLORS.N} />{wire(`${x + 30},434 ${x + 30},545`, 'N')}</>}
        {pole(x, 390, c.phase)}{pole(x + 30, 390, 'N')}
      </> : <>
        {active && <>{wire(`${x},260 ${x},390`, c.connected.phase ? c.phase : 'N')}<circle cx={x} cy={260} r={3} fill={COLORS[c.phase]} />{wire(`${x},434 ${x},545`, c.connected.phase ? c.phase : 'N')}</>}
        {pole(x, 390, c.phase)}
        <text x={x - 12} y={488} textAnchor="end">{[c.connected.phase && c.phase, c.connected.neutral && 'N'].filter(Boolean).join(' + ') || 'Non raccordé'}</text>
      </>}
      {c.connected.pe && <>{wire(`${x + 60},334 ${x + 60},545`, 'PE')}<circle cx={x + 60} cy={334} r={3} fill={COLORS.PE} /></>}
      <text x={x - 14} y={372}>{c.id} · {c.rating} A · 1P+N</text>
      <text x={x + 72} y={480}>{c.section.replace('.', ',')} mm²</text>
      <rect x={x - 18} y={545} width={100} height={42} rx={4} fill="white" stroke="#0f1b46" />
      {c.type === 'Éclairage' ? <g stroke="#0f1b46" fill="none"><circle cx={x + 30} cy={566} r={12} /><path d={`M${x + 22} 558 l16 16 m0 -16 l-16 16`} /></g> : <text x={x + 30} y={570} textAnchor="middle">{c.type === 'Prises' ? 'PC' : c.type === 'Spécialisé' ? 'SP' : 'EQ'}</text>}
      <text x={x + 30} y={609} textAnchor="middle" fontWeight="bold">{c.name.slice(0, 28)}</text>
      <text x={x + 30} y={628} textAnchor="middle">{c.equipment.slice(0, 30)}</text>
    </g>; })}
    <text x={30} y={658}>L : phase · N : neutre bleu · PE : protection vert, tirets de repérage (vert/jaune sur chantier)</text>
    <text x={30} y={678}>Point = jonction · croisement sans point = absence de jonction · aucun raccordement N–PE</text>
  </svg>;
});
