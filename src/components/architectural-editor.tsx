import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArchitecturalElectrical, DeviceSymbol } from '@/components/architectural-electrical';
import { DEVICE_LIBRARY, circuitStyle, type DeviceKind } from '@/lib/architecture/electrical';
import { measure, moveElement, nextId, planSchema, removeElement, snapPoint, wallLength, wallPoint, type Plan, type Point } from '@/lib/architecture/plan';

type Tool = 'select' | 'pan' | 'wall' | 'room' | 'door' | 'window' | 'device';
const TOOLS: { key: Tool; name: string }[] = [{ key: 'select', name: 'Sélectionner' }, { key: 'pan', name: 'Déplacer la vue' }, { key: 'wall', name: 'Dessiner un mur' }, { key: 'room', name: 'Dessiner une pièce' }, { key: 'door', name: 'Poser une porte' }, { key: 'window', name: 'Poser une fenêtre' }];

export function ArchitecturalEditor({ plan, onChange, undo, redo, canUndo, canRedo }: { plan: Plan; onChange: (p: Plan) => void; undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean }) {
  const [tool, setTool] = useState<Tool>('select');
  const [selected, setSelected] = useState('');
  const [deviceKind, setDeviceKind] = useState<DeviceKind>('light');
  const [anchor, setAnchor] = useState<Point | null>(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Plan | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [surfaceWidth, setSurfaceWidth] = useState(900);
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const observer = new ResizeObserver(entries => { const width = entries[0]?.contentRect.width; if (width) setSurfaceWidth(Math.max(200, Math.floor(width))); });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const drag = useRef<{ id: string; start: Point; original: Plan; next: Plan | null } | null>(null);
  const [wallThickness, setWallThickness] = useState('0.2');
  const [wallHeight, setWallHeight] = useState('2.8');
  const [building, setBuilding] = useState({ width: String(plan.width), depth: String(plan.depth) });
  useEffect(() => setBuilding({ width: String(plan.width), depth: String(plan.depth) }), [plan.width, plan.depth]);
  const displayed = preview ?? plan;
  const wall = plan.walls.find(w => w.id === selected);
  const room = plan.rooms.find(r => r.id === selected);
  const opening = plan.openings.find(o => o.id === selected);
  const attempt = (next: Plan) => {
    const result = planSchema.safeParse(next);
    if (!result.success) { const issue = result.error.issues[0]; setError(issue?.code === 'custom' ? issue.message : 'Valeur invalide : vérifiez les dimensions, les coordonnées et les limites du plan.'); return false; }
    setError(''); onChange(result.data); return true;
  };
  const point = (e: PointerEvent): Point | null => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return snapPoint(plan, { x: p.x, y: p.y });
  };
  const startElement = (e: PointerEvent<SVGGElement>, id: string) => {
    if (e.button !== 0 || tool === 'pan') return;
    e.stopPropagation();
    const p = point(e); if (!p) return;
    const targetWall = plan.walls.find(w => w.id === id);
    if ((tool === 'door' || tool === 'window') && targetWall) {
      const length = wallLength(targetWall);
      const projection = ((p.x - targetWall.a.x) * (targetWall.b.x - targetWall.a.x) + (p.y - targetWall.a.y) * (targetWall.b.y - targetWall.a.y)) / length;
      const width = tool === 'door' ? 0.9 : 1.2;
      const newId = nextId(plan, 'O');
      if (attempt({ ...plan, openings: [...plan.openings, { id: newId, wallId: id, kind: tool, offset: Math.max(0, Number((projection - width / 2).toFixed(4))), width, height: tool === 'door' ? 2.1 : 1.2, sill: tool === 'door' ? 0 : 0.9, hinge: 'left' }] })) { setSelected(newId); setTool('select'); }
      return;
    }
    if (tool !== 'select') { draw(e); return; }
    setSelected(id);
    if (plan.openings.some(o => o.id === id)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id, start: p, original: plan, next: null };
  };
  const draw = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (tool === 'device') { const p = point(e); if (!p) return; const id = nextId(plan, 'E'); if (attempt({ ...plan, devices: [...plan.devices, { id, kind: deviceKind, name: '', ...p, elevation: 0, rotation: 0, roomId: null, circuitId: null, notes: '' }] })) { setSelected(id); setTool('select'); } return; }
    if (tool !== 'wall' && tool !== 'room') return;
    const p = point(e); if (!p) return;
    if (!anchor) { setAnchor(p); setError(''); return; }
    const id = nextId(plan, tool === 'wall' ? 'M' : 'P');
    const next = tool === 'wall' ? { ...plan, walls: [...plan.walls, { id, name: '', a: anchor, b: p, thickness: Number(wallThickness), height: Number(wallHeight) }] } : { ...plan, rooms: [...plan.rooms, { id, name: '', x: Math.min(p.x, anchor.x), y: Math.min(p.y, anchor.y), width: Math.abs(p.x - anchor.x), depth: Math.abs(p.y - anchor.y) }] };
    if (attempt(next)) { setAnchor(null); setSelected(id); }
  };
  const move = (e: PointerEvent) => {
    const active = drag.current; if (!active) return;
    const p = point(e); if (!p) return;
    try {
      const next = moveElement(active.original, active.id, Number((p.x - active.start.x).toFixed(4)), Number((p.y - active.start.y).toFixed(4)));
      active.next = next; setPreview(next); setError('');
    } catch { active.next = null; setPreview(null); setError('Déplacement hors du plan : position initiale conservée.'); }
  };
  const end = () => { if (drag.current?.next) attempt(drag.current.next); drag.current = null; setPreview(null); };
  const nfield = (label: string, value: number, change: (n: number) => void) => <label className="text-sm" key={label}>{label}<Input type="number" step="any" value={value} onChange={e => change(Number(e.target.value))} /></label>;
  const wallPatch = (patch: Partial<NonNullable<typeof wall>>) => wall && attempt({ ...plan, walls: plan.walls.map(w => w.id === wall.id ? { ...w, ...patch } : w) });
  const roomPatch = (patch: Partial<NonNullable<typeof room>>) => room && attempt({ ...plan, rooms: plan.rooms.map(r => r.id === room.id ? { ...r, ...patch } : r) });
  const openingPatch = (patch: Partial<NonNullable<typeof opening>>) => opening && attempt({ ...plan, openings: plan.openings.map(o => o.id === opening.id ? { ...o, ...patch } : o) });

  return <div className="space-y-4">
    <Panel>
      <h2 className="mb-3 font-semibold">Dimensions du bâtiment</h2>
      <p className="mb-3 text-sm text-muted-foreground">L’espace initial de 20 × 15 m est une surface de travail, pas une mesure de votre bâtiment. Renseignez vos dimensions et votre source. Toutes les saisies géométriques sont en mètres.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm">Largeur du bâtiment (m)<Input type="number" min="1" max="500" step="any" value={building.width} onChange={e => setBuilding({ ...building, width: e.target.value })} /></label>
        <label className="text-sm">Profondeur du bâtiment (m)<Input type="number" min="1" max="500" step="any" value={building.depth} onChange={e => setBuilding({ ...building, depth: e.target.value })} /></label>
        <div className="flex items-end"><Button variant="outline" onClick={() => attempt({ ...plan, width: Number(building.width), depth: Number(building.depth) })}>Appliquer les dimensions</Button></div>
        <label className="text-sm">Source des dimensions<Input value={plan.reference} maxLength={300} onChange={e => attempt({ ...plan, reference: e.target.value })} /></label>
      </div>
    </Panel>
    <Panel className="min-w-0">
      <div className="mb-3 flex flex-wrap gap-2">{TOOLS.map(t => <Button key={t.key} size="sm" variant={tool === t.key ? 'default' : 'outline'} aria-pressed={tool === t.key} onClick={() => { setTool(t.key); setAnchor(null); }}>{t.name}</Button>)}<Button size="sm" variant="outline" disabled={!canUndo} onClick={() => { undo(); setAnchor(null); }}>Annuler</Button><Button size="sm" variant="outline" disabled={!canRedo} onClick={() => { redo(); setAnchor(null); }}>Rétablir</Button></div>
      <div className="mb-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm">Épaisseur des nouveaux murs (m)<Input type="number" step="any" value={wallThickness} onChange={e => setWallThickness(e.target.value)} /></label>
        <label className="text-sm">Hauteur des nouveaux murs (m)<Input type="number" step="any" value={wallHeight} onChange={e => setWallHeight(e.target.value)} /></label>
        <label className="text-sm">Pas de grille (m)<select className="field-select" value={plan.grid} onChange={e => attempt({ ...plan, grid: Number(e.target.value) })}>{[0.01, 0.05, 0.1, 0.25, 0.5, 1, 2].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        <label className="text-sm">Unité des cotations<select className="field-select" value={plan.unit} onChange={e => attempt({ ...plan, unit: e.target.value as Plan['unit'] })}><option value="m">Mètres</option><option value="cm">Centimètres</option></select></label>
      </div>
      <div className="mb-3 flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={plan.snap} onChange={e => attempt({ ...plan, snap: e.target.checked })} />Aligner sur la grille</label><label className="flex items-center gap-2"><input type="checkbox" checked={plan.dimensions} onChange={e => attempt({ ...plan, dimensions: e.target.checked })} />Afficher les cotations</label></div>
      <p className="mb-3 text-sm text-muted-foreground">Murs et pièces : cliquez ou touchez deux points. Porte/fenêtre : touchez un mur. Sélection : glissez un mur ou une pièce ; modifiez une ouverture par ses propriétés. Molette et pincement : zoom. « Déplacer la vue » : déplacement de la surface.</p>
      <p className="mb-3 text-xs text-muted-foreground">Les dimensions initiales des nouveaux murs et ouvertures sont des exemples modifiables ; elles ne constituent aucune prescription.</p>
      {tool === 'device' && <p role="status" className="mb-3 text-sm">Placement : {DEVICE_LIBRARY.find(k => k.kind === deviceKind)?.name}. Touchez le plan ; hauteur, pièce et circuit restent à renseigner.</p>}
      {anchor && <p role="status" className="mb-3 text-sm">Premier point : {measure(plan, anchor.x)} ; {measure(plan, anchor.y)}. Choisissez le second point.<Button size="sm" variant="ghost" onClick={() => setAnchor(null)}>Abandonner le tracé</Button></p>}
      {error && <p role="alert" className="mb-3 rounded-lg border p-3 text-sm text-destructive">{error}</p>}
      <TransformWrapper minScale={0.3} maxScale={8} initialScale={0.8} centerOnInit wheel={{ step: 0.05 }} panning={{ disabled: tool !== 'pan' }} doubleClick={{ disabled: true }}>
        {({ zoomIn, zoomOut, resetTransform }) => <>
          <div className="mb-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => zoomIn()}>Agrandir le plan</Button><Button size="sm" variant="outline" onClick={() => zoomOut()}>Réduire le plan</Button><Button size="sm" variant="outline" onClick={() => resetTransform()}>Recentrer le plan</Button></div>
          <div ref={surface} className="overflow-hidden rounded-lg border bg-muted/30" data-testid="plan-surface"><TransformComponent wrapperStyle={{ width: '100%', height: 550, touchAction: 'none' }}>
            <svg ref={svg} role="img" aria-label="Plan architectural 2D" data-testid="architectural-plan" viewBox={`-1 -1 ${plan.width + 2} ${plan.depth + 2}`} width={surfaceWidth} height={550} className="bg-card text-foreground" onPointerDown={draw} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { drag.current = null; setPreview(null); }}>
              <defs><pattern id="architecture-grid" width={plan.grid} height={plan.grid} patternUnits="userSpaceOnUse"><path d={`M ${plan.grid} 0 L 0 0 0 ${plan.grid}`} fill="none" stroke="var(--border)" strokeWidth={Math.max(0.003, plan.grid / 100)} /></pattern></defs>
              <rect x={0} y={0} width={plan.width} height={plan.depth} fill="url(#architecture-grid)" stroke="var(--primary)" strokeWidth={0.02} />
              <text x={plan.width / 2} y={-0.35} textAnchor="middle" fontSize={0.3} fill="currentColor">{measure(plan, plan.width)} × {measure(plan, plan.depth)}</text>
              {displayed.rooms.map(r => <g key={r.id} role="button" aria-label={`Sélectionner la pièce ${r.id}`} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(r.id); } }} onPointerDown={e => startElement(e, r.id)}>
                <rect x={r.x} y={r.y} width={r.width} height={r.depth} fill="var(--primary)" fillOpacity={selected === r.id ? 0.16 : 0.04} stroke="var(--primary)" strokeWidth={selected === r.id ? 0.06 : 0.02} strokeDasharray="0.15 0.08" />
                <text x={r.x + r.width / 2} y={r.y + r.depth / 2} textAnchor="middle" fontSize={0.28} fill="currentColor" pointerEvents="none">{r.id} · {r.name || 'Pièce'}<tspan x={r.x + r.width / 2} dy={0.35}>{(r.width * r.depth).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} m²</tspan></text>
              </g>)}
              {displayed.walls.map(w => <g key={w.id} role="button" aria-label={`Sélectionner le mur ${w.id}`} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(w.id); } }} onPointerDown={e => startElement(e, w.id)}>
                <line x1={w.a.x} y1={w.a.y} x2={w.b.x} y2={w.b.y} stroke="transparent" strokeWidth={Math.max(0.5, w.thickness)} />
                <line x1={w.a.x} y1={w.a.y} x2={w.b.x} y2={w.b.y} stroke={selected === w.id ? 'var(--primary)' : 'var(--foreground)'} strokeWidth={w.thickness} pointerEvents="none" />
                {plan.dimensions && <text x={(w.a.x + w.b.x) / 2} y={(w.a.y + w.b.y) / 2 - w.thickness / 2 - 0.18} textAnchor="middle" fontSize={0.27} fill="currentColor" pointerEvents="none">{w.id} · {measure(plan, wallLength(w))}</text>}
              </g>)}
              {displayed.openings.map(o => {
                const w = displayed.walls.find(w => w.id === o.wallId); if (!w) return null;
                const a = wallPoint(w, o.offset), b = wallPoint(w, o.offset + o.width);
                const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
                return <g key={o.id} role="button" aria-label={`Sélectionner ${o.kind === 'door' ? 'la porte' : 'la fenêtre'} ${o.id}`} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(o.id); } }} onPointerDown={e => startElement(e, o.id)}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--card)" strokeWidth={w.thickness + 0.02} />
                  {o.kind === 'window' ? <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--primary)" strokeWidth={0.07} /> : <g transform={`translate(${o.hinge === 'left' ? a.x : b.x} ${o.hinge === 'left' ? a.y : b.y}) rotate(${angle + (o.hinge === 'left' ? 0 : 180)})`}><path d={`M 0 0 L 0 ${o.width} M 0 ${o.width} A ${o.width} ${o.width} 0 0 0 ${o.width} 0`} fill="none" stroke="var(--primary)" strokeWidth={0.035} /></g>}
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={0.5} />
                  <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 + 0.4} fontSize={0.25} fill="currentColor" pointerEvents="none">{o.id}{plan.dimensions ? ` · ${measure(plan, o.width)}` : ''}</text>
                </g>;
              })}
              {displayed.connections.map(c => { const from = displayed.devices.find(d => d.id === c.from), to = displayed.devices.find(d => d.id === c.to); if (!from || !to) return null; const style = circuitStyle(displayed.circuits.find(v => v.id === c.circuitId)?.category ?? ''); return <g key={c.id} role="button" tabIndex={0} aria-label={`Sélectionner la liaison ${c.id}`} onPointerDown={e => { if (tool === 'select') { e.stopPropagation(); setSelected(c.id); } }} onKeyDown={e => { if (e.key === 'Enter') setSelected(c.id); }}><polyline points={[from, ...c.via, to].map(p => `${p.x},${p.y}`).join(' ')} stroke={style.color} strokeWidth={0.04} strokeDasharray={c.kind === 'commande' ? '0.08 0.06' : style.dash} fill="none" /><polyline points={[from, ...c.via, to].map(p => `${p.x},${p.y}`).join(' ')} stroke="transparent" strokeWidth={0.3} fill="none" /><text x={from.x + 0.35} y={from.y + 0.3} fontSize={0.2} fill={style.color}>{c.id} · {c.circuitId}</text></g>; })}
              {displayed.devices.map(d => <g key={d.id} role="button" tabIndex={0} aria-label={`Sélectionner l’équipement ${d.id}`} onPointerDown={e => startElement(e, d.id)} onKeyDown={e => { if (e.key === 'Enter') setSelected(d.id); }}><DeviceSymbol device={d} /></g>)}
              {anchor && <circle cx={anchor.x} cy={anchor.y} r={0.1} fill="var(--primary)" pointerEvents="none" />}
            </svg>
          </TransformComponent></div>
        </>}
      </TransformWrapper>
      <p className="mt-3 text-sm" data-testid="architecture-count">{plan.walls.length} mur(s) · {plan.rooms.length} pièce(s) · {plan.openings.length} ouverture(s)</p>
      <p className="mt-2 text-sm" data-testid="electrical-count">{plan.devices.length} équipement(s) · {plan.circuits.length} circuit(s) · {plan.connections.length} liaison(s) validée(s)</p>
    </Panel>
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Panel><h2 className="mb-3 font-semibold">Éléments du plan</h2>{![...plan.walls, ...plan.rooms, ...plan.openings].length && <p className="text-sm text-muted-foreground">Aucun élément : choisissez un outil et tracez sur la grille.</p>}<div className="flex flex-wrap gap-2">{[...plan.walls, ...plan.rooms, ...plan.openings].map(e => <Button key={e.id} size="sm" variant={selected === e.id ? 'default' : 'outline'} onClick={() => { setSelected(e.id); setTool('select'); }}>{e.id}{'name' in e && e.name ? ` · ${e.name}` : ''}</Button>)}</div></Panel>
      <Panel><h2 className="mb-3 font-semibold">Propriétés {selected}</h2>{!wall && !room && !opening && <p className="text-sm text-muted-foreground">Sélectionnez un élément dans le dessin ou dans la liste. Les coordonnées sont mesurées depuis l’angle supérieur gauche ; les murs sont cotés sur leur axe.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {wall && <><label className="text-sm sm:col-span-2">Désignation du mur<Input value={wall.name} maxLength={80} onChange={e => wallPatch({ name: e.target.value })} /></label>{nfield('Début X du mur (m)', wall.a.x, x => wallPatch({ a: { ...wall.a, x } }))}{nfield('Début Y du mur (m)', wall.a.y, y => wallPatch({ a: { ...wall.a, y } }))}{nfield('Fin X du mur (m)', wall.b.x, x => wallPatch({ b: { ...wall.b, x } }))}{nfield('Fin Y du mur (m)', wall.b.y, y => wallPatch({ b: { ...wall.b, y } }))}{nfield('Épaisseur du mur (m)', wall.thickness, thickness => wallPatch({ thickness }))}{nfield('Hauteur du mur (m)', wall.height, height => wallPatch({ height }))}{nfield('Longueur du mur (m)', Number(wallLength(wall).toFixed(4)), length => { const old = wallLength(wall); wallPatch({ b: { x: wall.a.x + (wall.b.x - wall.a.x) * length / old, y: wall.a.y + (wall.b.y - wall.a.y) * length / old } }); })}<p className="text-sm sm:col-span-2">Longueur sur axe : {measure(plan, wallLength(wall))}. Supprimer ce mur retire aussi ses ouvertures.</p></>}
          {room && <><label className="text-sm sm:col-span-2">Nom de la pièce<Input value={room.name} maxLength={80} onChange={e => roomPatch({ name: e.target.value })} /></label>{nfield('Position X de la pièce (m)', room.x, x => roomPatch({ x }))}{nfield('Position Y de la pièce (m)', room.y, y => roomPatch({ y }))}{nfield('Largeur de la pièce (m)', room.width, width => roomPatch({ width }))}{nfield('Profondeur de la pièce (m)', room.depth, depth => roomPatch({ depth }))}<p className="text-sm sm:col-span-2">La pièce décrit une zone rectangulaire ; elle ne crée pas automatiquement de murs.</p></>}
          {opening && <><label className="text-sm">Mur de l’ouverture<select className="field-select" value={opening.wallId} onChange={e => openingPatch({ wallId: e.target.value })}>{plan.walls.map(w => <option key={w.id}>{w.id}</option>)}</select></label>{nfield('Distance depuis le début du mur (m)', opening.offset, offset => openingPatch({ offset }))}{nfield('Largeur de l’ouverture (m)', opening.width, width => openingPatch({ width }))}{nfield('Hauteur de l’ouverture (m)', opening.height, height => openingPatch({ height }))}{opening.kind === 'window' && nfield('Hauteur d’allège (m)', opening.sill, sill => openingPatch({ sill }) )}{opening.kind === 'door' && <label className="text-sm">Charnière de la porte<select className="field-select" value={opening.hinge} onChange={e => openingPatch({ hinge: e.target.value as 'left' | 'right' })}><option value="left">Début de l’ouverture</option><option value="right">Fin de l’ouverture</option></select></label>}</>}
        </div>
        {(wall || room || opening) && <Button className="mt-4" variant="outline" onClick={() => { if (attempt(removeElement(plan, selected))) setSelected(''); }}>Supprimer {selected}</Button>}
      </Panel>
    </div>
    <ArchitecturalElectrical plan={plan} selected={selected} onSelect={id => { setSelected(id); setTool('select'); }} onPlace={kind => { setDeviceKind(kind); setTool('device'); setAnchor(null); }} apply={attempt} />
    <p className="text-xs text-muted-foreground">Plan architectural déclaré : aucune validation structurelle, aucun raccordement électrique ni conformité réglementaire déduits du dessin. Pièces rectangulaires, portes représentées par leur battant ; jonctions de murs non calculées. Les anciens schémas et implantations restent indépendants et inchangés.</p>
  </div>;
}