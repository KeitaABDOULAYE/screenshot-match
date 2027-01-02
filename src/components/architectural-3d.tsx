import { Component, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Edges, OrbitControls } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DEVICE_LIBRARY, circuitStyle } from '@/lib/architecture/electrical';
import { wallSolids } from '@/lib/architecture/geometry3d';
import { planSchema, wallPoint, type Plan } from '@/lib/architecture/plan';

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <p role="alert" className="p-5">La vue 3D n’a pas pu être affichée sur cet appareil. Le plan 2D est conservé.</p> : this.props.children; }
}
function SceneLabel({ text, position }: { text: string; position: [number, number, number] }) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null);
  useEffect(() => {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 64;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 512, 64); ctx.fillStyle = '#0f1b46'; ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 256, 32, 490);
    const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; setTexture(map);
    return () => map.dispose();
  }, [text]);
  return texture ? <sprite position={position} scale={[1.8, 0.225, 1]}><spriteMaterial map={texture} depthWrite={false} /></sprite> : null;
}
function Camera({ plan, onView }: { plan: Plan; onView: (view: Plan['view3d']) => void }) {
  const { camera, invalidate, gl } = useThree();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const frames = useRef(0);
  useFrame(() => { if (frames.current++ === 1) gl.domElement.dataset['sceneReady'] = 'true'; else if (frames.current === 1) invalidate(); });
  const cameraKey = plan.view3d.camera?.join(',') ?? '';
  const targetKey = plan.view3d.target?.join(',') ?? '';
  useEffect(() => {
    const center = [plan.width / 2, 0, plan.depth / 2] as const;
    const size = Math.max(plan.width, plan.depth, 5);
    const position = plan.view3d.camera ?? (plan.view3d.mode === 'interior' ? [center[0], 1.6, center[2]] as const : [center[0] + size * 0.7, size * 0.9, center[2] + size * 0.9] as const);
    const target = plan.view3d.target ?? (plan.view3d.mode === 'interior' ? [center[0] + 3, 1.6, center[2]] as const : center);
    camera.position.set(...position);
    controls.current?.target.set(target[0], target[1], target[2]);
    camera.lookAt(target[0], target[1], target[2]); controls.current?.update(); invalidate();
  }, [camera, invalidate, plan.width, plan.depth, plan.view3d.mode, cameraKey, targetKey]);
  return <OrbitControls ref={controls} makeDefault enableDamping={false} minDistance={0.3} maxDistance={2000} maxPolarAngle={Math.PI / 2 - 0.01} onEnd={() => { if (!controls.current) return; const p = camera.position, t = controls.current.target; onView({ ...plan.view3d, camera: [p.x, Math.max(0.05, p.y), p.z], target: [t.x, Math.max(0, Math.min(20, t.y)), t.z] }); }} />;
}
function Building({ plan }: { plan: Plan }) {
  return <>
    <color attach="background" args={['#eef3fa']} />
    <ambientLight intensity={0.7} /><directionalLight position={[20, 35, 10]} intensity={2} />
    <mesh position={[plan.width / 2, -0.12, plan.depth / 2]}><boxGeometry args={[plan.width, 0.2, plan.depth]} /><meshStandardMaterial color="#d5dfed" roughness={0.8} /><Edges color="#7487a0" /></mesh>
    {plan.rooms.map(r => <group key={r.id}><mesh position={[r.x + r.width / 2, 0.002, r.y + r.depth / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[r.width, r.depth]} /><meshStandardMaterial color="#bdd3ee" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} /></mesh><SceneLabel text={`${r.id} · ${r.name || 'Pièce'}`} position={[r.x + r.width / 2, 0.12, r.y + r.depth / 2]} /></group>)}
    {plan.walls.filter(w => !plan.view3d.hiddenWalls.includes(w.id)).map(w => { const angle = -Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x); return <group key={w.id}>
      {wallSolids(plan, w).map((solid, i) => { const p = wallPoint(w, solid.offset + solid.width / 2); return <mesh key={i} position={[p.x, solid.base + solid.height / 2, p.y]} rotation={[0, angle, 0]}><boxGeometry args={[solid.width, solid.height, w.thickness]} /><meshStandardMaterial color="#f5f6f8" roughness={0.85} /><Edges color="#7487a0" /></mesh>; })}
      {plan.openings.filter(o => o.wallId === w.id).map(o => { const p = wallPoint(w, o.offset + o.width / 2); return <mesh key={o.id} position={[p.x, o.sill + o.height / 2, p.y]} rotation={[0, angle, 0]}><boxGeometry args={[o.width, o.height, Math.min(0.05, w.thickness)]} /><meshStandardMaterial color={o.kind === 'door' ? '#b69a76' : '#7ac8e6'} roughness={o.kind === 'door' ? 0.8 : 0.15} /><Edges color="#176bd1" /></mesh>; })}
    </group>; })}
    {plan.devices.map(d => <group key={d.id} position={[d.x, d.elevation + 0.12, d.y]} rotation={[0, -d.rotation * Math.PI / 180, 0]}><mesh><boxGeometry args={[0.24, 0.24, 0.15]} /><meshStandardMaterial color={circuitStyle(plan.circuits.find(c => c.id === d.circuitId)?.category ?? '').color} /><Edges color="#ffffff" /></mesh><SceneLabel text={`${d.id} · ${DEVICE_LIBRARY.find(k => k.kind === d.kind)?.mark}`} position={[0, 0.3, 0]} /></group>)}
  </>;
}
export default function Architectural3D({ plan, onChange }: { plan: Plan; onChange: (p: Plan) => void }) {
  const [height, setHeight] = useState('2.8');
  const [error, setError] = useState('');
  const apply = (next: Plan) => { const result = planSchema.safeParse(next); if (!result.success) { setError('Paramètres invalides : vérifiez notamment la hauteur des ouvertures et les limites de la caméra.'); return; } setError(''); onChange(result.data); };
  const solids = plan.walls.filter(w => !plan.view3d.hiddenWalls.includes(w.id)).reduce((n, w) => n + wallSolids(plan, w).length, 0);
  return <Panel className="min-w-0">
    <h2 className="mb-3 font-semibold">Vue architecturale 3D synchronisée</h2><p className="mb-3 text-sm text-muted-foreground">Vue technique simplifiée issue exactement du plan 2D, sans deuxième copie de géométrie. Les ouvertures découpent les murs. Portes représentées fermées et vitrages opaques ; équipements symboliques, sans dimensions réelles constructeur.</p>
    <div className="mb-3 flex flex-wrap gap-2"><Button variant="outline" onClick={() => apply({ ...plan, view3d: { ...plan.view3d, mode: 'exterior', camera: null, target: null } })}>Vue extérieure</Button><Button variant="outline" onClick={() => apply({ ...plan, view3d: { ...plan.view3d, mode: 'interior', camera: null, target: null } })}>Vue intérieure</Button><Button variant="outline" onClick={() => apply({ ...plan, view3d: { ...plan.view3d, camera: null, target: null } })}>Recentrer la caméra</Button></div>
    <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><label className="text-sm">Hauteur commune des murs (m)<Input type="number" min="0.5" max="20" step="any" value={height} onChange={e => setHeight(e.target.value)} /></label><Button className="self-end" variant="outline" onClick={() => apply({ ...plan, walls: plan.walls.map(w => ({ ...w, height: Number(height) })) })}>Appliquer la hauteur aux murs</Button></div>
    <div className="mb-3 flex flex-wrap gap-4">{plan.walls.map(w => <label key={w.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={plan.view3d.hiddenWalls.includes(w.id)} onChange={e => apply({ ...plan, view3d: { ...plan.view3d, hiddenWalls: e.target.checked ? [...plan.view3d.hiddenWalls, w.id] : plan.view3d.hiddenWalls.filter(id => id !== w.id) } })} />Masquer la paroi {w.id}</label>)}</div>
    {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
    <p className="mb-3 text-xs text-muted-foreground">Glisser : rotation ; bouton droit ou deux doigts : déplacement ; molette/pincement : zoom. Les réglages de caméra et de masquage sont inclus dans le plan sauvegardé en PRO.</p>
    <div className="h-[500px] overflow-hidden rounded-lg border" data-testid="architecture-3d"><SceneBoundary><Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ near: 0.2, far: Math.max(100, Math.max(plan.width, plan.depth) * 6), fov: 45 }} gl={{ antialias: true }} fallback={<p className="p-5">WebGL indisponible : utilisez le plan 2D sur cet appareil.</p>}><Building plan={plan} /><Camera plan={plan} onView={view3d => apply({ ...plan, view3d })} /></Canvas></SceneBoundary></div>
    <p className="mt-3 text-sm" data-testid="3d-count">{plan.walls.length - plan.view3d.hiddenWalls.length} paroi(s) visible(s) · {solids} volume(s) de mur · {plan.openings.length} ouverture(s) · {plan.devices.length} équipement(s)</p>
  </Panel>;
}