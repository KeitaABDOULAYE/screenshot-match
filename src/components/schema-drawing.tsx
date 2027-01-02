import { forwardRef } from 'react';
import { schemaTopology, schemaCircuitPhases, schemaCircuitNeutral, schemaCircuitPoles, schemaWiringSchedule, schemaDrawingColumns, type Conductor, type SchemaValues } from '@/lib/calc/schema';

// Conductor identification is deliberately independent from the UI theme.
const COLORS: Record<Conductor, string> = { L1: '#874322', L2: '#202938', L3: '#737373', N: '#176bd1', PE: '#288447' };
export const SchemaDrawing = forwardRef<SVGSVGElement, { values: SchemaValues; multi: boolean }>(function SchemaDrawing({ values: v, multi }, ref) {
  const { phases, groups } = schemaTopology(v);
  const columns = schemaDrawingColumns(v);
  const width = Math.max(1020, ...Object.values(columns).map(column => column * 240 + 400));
  const height = 170 + groups.length * 540 + 60;
  const schedule = schemaWiringSchedule(v);
  const hasLabels = schedule.some(w => v.terminalLabels?.[w.from]?.trim() || v.terminalLabels?.[w.to]?.trim());
  const exportedHeight = height + (hasLabels ? 140 + schedule.length * 70 : 0);
  const conductors: Conductor[] = multi ? [...phases, 'N'] : ['L1'];
  const trunkX = (c: Conductor) => 55 + conductors.indexOf(c) * 22;
  const wire = (points: string, c: Conductor) => <polyline points={points} fill="none" stroke={COLORS[c]} strokeWidth={2} strokeDasharray={c === 'PE' ? '7 3' : undefined} />;
  const pole = (x: number, y: number, c: Conductor) => <g stroke={COLORS[c]} strokeWidth={2} fill="none"><line x1={x} y1={y} x2={x} y2={y + 15} /><line x1={x} y1={y + 15} x2={x - 9} y2={y + 31} /><line x1={x} y1={y + 31} x2={x} y2={y + 44} /></g>;
  return <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${exportedHeight}`} width={width} height={exportedHeight} role="img" aria-label={multi ? 'Schéma multifilaire du tableau' : 'Schéma unifilaire du tableau'} fontFamily="sans-serif" fontSize={12} fill="#0f1b46">
    <rect width={width} height={exportedHeight} fill="white" />
    <text x={25} y={25} fontSize={16} fontWeight="bold">XYNERGIX CI · {multi ? 'Schéma multifilaire' : 'Schéma unifilaire'}</text>
    <text x={25} y={46}>Distribution pédagogique · caractéristiques saisies · à vérifier avant réalisation</text>
    {conductors.map(c => <g key={c}><text x={trunkX(c)} y={70} textAnchor="middle" fill={COLORS[c]}>{multi ? c : v.system === 'tri' ? 'L1/L2/L3 + N' : 'L + N'}</text>{wire(`${trunkX(c)},73 ${trunkX(c)},80`, c)}{pole(trunkX(c), 80, c)}{wire(`${trunkX(c)},124 ${trunkX(c)},${height - 80}`, c)}</g>)}
    <rect x={36} y={77} width={conductors.length * 22 + 20} height={51} rx={4} fill="none" stroke="#0f1b46" strokeDasharray="4 3" />
    <text x={160} y={102}>Q0 · {v.general} A · {v.system === 'tri' ? '4P' : '2P'}</text>
    <text x={160} y={125}>{multi ? 'Arrivée commune, bus aval séparés par différentiel' : 'Conducteurs actifs regroupés ; PE représenté séparément'}</text>
    {wire(`25,150 25,${height - 80}`, 'PE')}<text x={160} y={150} fill={COLORS.PE}>Borne PE · aucune liaison N–PE</text>
    {groups.map((g, index) => {
      const y = 170 + index * 540;
      const circuits = v.circuits.filter(c => (c.differentialId ?? 'ID0') === g.id);
      const busY = (c: Conductor) => y + 140 + conductors.indexOf(c) * 18;
      const peY = y + 222;
      return <g key={g.id} data-differential={g.id}>
        <title>{`${g.id} · ${g.rating} A / ${g.sensitivity} mA · ${g.type} · ${g.reference || 'Notice à renseigner'}`}</title>
        <rect x={140} y={y} width={width - 160} height={520} rx={8} fill="none" stroke="#ccd3de" />
        <text x={160} y={y + 25} fontSize={15} fontWeight="bold">{g.id} · {g.rating} A / {g.sensitivity} mA · type {g.type}</text>
        <text x={160} y={y + 46}>Notice : {g.reference.slice(0, 90) || 'à renseigner'} · {circuits.length} départ(s)</text>
        {conductors.map((c, i) => { const x = 170 + i * 30; return <g key={c}>
          {wire(`${trunkX(c)},${y + 62 + i * 3} ${x},${y + 62 + i * 3} ${x},${y + 70}`, c)}<circle cx={trunkX(c)} cy={y + 62 + i * 3} r={3} fill={COLORS[c]} />
          {pole(x, y + 70, c)}{wire(`${x},${y + 114} ${x},${busY(c)} ${width - 35},${busY(c)}`, c)}
          <text x={width - 42} y={busY(c) - 4} textAnchor="end" fill={COLORS[c]}>{g.id} · {multi ? c : v.system === 'tri' ? 'L1/L2/L3 + N' : 'L + N'}</text>
        </g>; })}
        <rect x={150} y={y + 67} width={conductors.length * 30 + 15} height={51} rx={4} fill="none" stroke="#0f1b46" strokeDasharray="4 3" />
        {wire(`25,${peY} ${width - 35},${peY}`, 'PE')}<circle cx={25} cy={peY} r={3} fill={COLORS.PE} />
        {circuits.length === 0 && <text x={340} y={y + 320}>Aucun départ affecté</text>}
        {circuits.map(c => {
          const x = 340 + ((columns[c.id] ?? 1) - 1) * 240;
          const withNeutral = schemaCircuitNeutral(c);
          const circuitPhases = schemaCircuitPhases(c);
          const tri = c.supply === 'tri';
          const peX = x + (tri ? 120 : 60);
          const center = x + (tri ? 60 : 30);
          const active = c.connected.phase || withNeutral && c.connected.neutral;
          return <g key={c.id} data-circuit={c.id}>
            <title>{`${c.id} · ${c.name} · ${g.id} · ${c.reference || 'Référence à renseigner'} · ${c.equipment}`}</title>
            {multi ? <>
              {circuitPhases.map((phase, j) => { const px = x + j * 30; return <g key={phase} data-conductor={phase}>
                {c.connected.phase && <>{wire(`${px},${busY(phase)} ${px},${y + 260}`, phase)}<circle cx={px} cy={busY(phase)} r={3} fill={COLORS[phase]} />{wire(`${px},${y + 304} ${px},${y + 400}`, phase)}</>}
                {pole(px, y + 260, phase)}
              </g>; })}
              {withNeutral && <g data-conductor="N">{c.connected.neutral && <>{wire(`${x + circuitPhases.length * 30},${busY('N')} ${x + circuitPhases.length * 30},${y + 260}`, 'N')}<circle cx={x + circuitPhases.length * 30} cy={busY('N')} r={3} fill={COLORS.N} />{wire(`${x + circuitPhases.length * 30},${y + 304} ${x + circuitPhases.length * 30},${y + 400}`, 'N')}</>}{pole(x + circuitPhases.length * 30, y + 260, 'N')}</g>}
            </> : <>
              {active && <>{wire(`${x},${busY('L1')} ${x},${y + 260}`, c.connected.phase ? c.phase : 'N')}<circle cx={x} cy={busY('L1')} r={3} fill={COLORS.L1} />{wire(`${x},${y + 304} ${x},${y + 400}`, c.connected.phase ? c.phase : 'N')}</>}
              {pole(x, y + 260, c.phase)}
              <text x={x - 12} y={y + 365} textAnchor="end">{[...(c.connected.phase ? circuitPhases : []), withNeutral && c.connected.neutral && 'N'].filter(Boolean).join(' + ') || 'Non raccordé'}</text>
            </>}
            {c.connected.pe && <>{wire(`${peX},${peY} ${peX},${y + 400}`, 'PE')}<circle cx={peX} cy={peY} r={3} fill={COLORS.PE} /></>}
            <text x={x - 14} y={y + 249}>{c.id} · {c.rating} A · {schemaCircuitPoles(c)}</text>
            <text x={x + (tri ? 140 : 72)} y={y + 350}>{c.section.replace('.', ',')} mm²</text>
            <rect x={x - 18} y={y + 400} width={tri ? 150 : 100} height={42} rx={4} fill="white" stroke="#0f1b46" />
            {c.type === 'Éclairage' ? <g stroke="#0f1b46" fill="none"><circle cx={center} cy={y + 421} r={12} /><path d={`M${center - 8} ${y + 413} l16 16 m0 -16 l-16 16`} /></g> : <text x={center} y={y + 425} textAnchor="middle">{c.type === 'Prises' ? 'PC' : c.type === 'Spécialisé' ? 'SP' : 'EQ'}</text>}
            <text x={center} y={y + 465} textAnchor="middle" fontWeight="bold">{c.name.slice(0, 28)}</text>
            <text x={center} y={y + 485} textAnchor="middle">{c.equipment.slice(0, 30)}</text>
          </g>;
        })}
      </g>;
    })}
    <text x={25} y={height - 35}>L : phase · N : neutre bleu · PE : protection vert, tirets de repérage (vert/jaune sur chantier)</text>
    <text x={25} y={height - 15}>Point = jonction · croisement sans point = absence de jonction · neutres aval non interconnectés</text>
    {hasLabels && <g>
      <text x={25} y={height + 25} fontSize={16} fontWeight="bold">Repérage des liaisons · saisies utilisateur non vérifiées</text>
      <text x={25} y={height + 46}>Notice : {(v.terminalReference?.trim() || 'à renseigner').slice(0, 100)}</text>
      <text x={25} y={height + 64}>{v.terminalReference?.trim().slice(100)}</text>
      <text x={25} y={height + 84}>Points logiques conservés pour les bornes non renseignées · aucun plan d’exécution physique</text>
      {schedule.map((w, i) => <g key={w.id} data-connection={w.id}>
        <text x={25} y={height + 110 + i * 70}>{w.id} · {w.documented ? 'deux repères saisis' : 'incomplet'}</text>
        <text x={25} y={height + 128 + i * 70}>De : {w.fromLabel}</text>
        <text x={25} y={height + 146 + i * 70}>Vers : {w.toLabel}</text>
      </g>)}
    </g>}
  </svg>;
});
