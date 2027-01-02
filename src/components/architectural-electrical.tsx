import { useEffect, useState } from 'react';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CIRCUIT_CATEGORIES, DEVICE_LIBRARY, connectionLength, type Connection, type Device, type DeviceKind } from '@/lib/architecture/electrical';
import { measure, nextId, removeElement, type Plan } from '@/lib/architecture/plan';

export function DeviceSymbol({ device }: { device: Device }) {
  const mark = DEVICE_LIBRARY.find(k => k.kind === device.kind)?.mark ?? 'EQ';
  return <g transform={`translate(${device.x} ${device.y})`}>
    <g transform={`rotate(${device.rotation})`} stroke="var(--primary)" fill="var(--card)" strokeWidth={0.035}>
      {['light', 'socket', 'special-socket', 'switch', 'two-way'].includes(device.kind) ? <circle r={0.22} /> : device.kind === 'supply' ? <path d="M 0 -0.25 L 0.25 0.22 -0.25 0.22 Z" /> : <rect x={-0.25} y={-0.2} width={0.5} height={0.4} />}
      {device.kind === 'light' && <path d="M -0.15 -0.15 L 0.15 0.15 M -0.15 0.15 L 0.15 -0.15" />}
      {['socket', 'special-socket'].includes(device.kind) && <path d="M -0.08 -0.12 L -0.08 0.12 M 0.08 -0.12 L 0.08 0.12" />}
      {['switch', 'two-way'].includes(device.kind) && <path d={`M 0 0 L 0.35 -0.25${device.kind === 'two-way' ? ' M 0 0 L 0.35 0.25' : ''}`} />}
      {device.kind === 'panel' && <path d="M -0.08 -0.2 V 0.2 M 0.08 -0.2 V 0.2" />}
      {device.kind === 'junction' && <path d="M -0.15 0 H 0.15 M 0 -0.15 V 0.15" />}
    </g>
    <text y={-0.36} fontSize={0.22} textAnchor="middle" fill="currentColor">{device.id} · {mark}</text>
    {device.name && <text y={0.55} fontSize={0.2} textAnchor="middle" fill="currentColor">{device.name}</text>}
  </g>;
}

const emptyLink = { circuitId: '', from: '', to: '', kind: 'commande' as Connection['kind'], via: [] as { x: number; y: number }[] };
export function ArchitecturalElectrical({ plan, selected, onSelect, onPlace, apply }: { plan: Plan; selected: string; onSelect: (id: string) => void; onPlace: (kind: DeviceKind) => void; apply: (p: Plan) => boolean }) {
  const [circuitName, setCircuitName] = useState('');
  const [category, setCategory] = useState<typeof CIRCUIT_CATEGORIES[number]>('Éclairage');
  const [draft, setDraft] = useState(emptyLink);
  const [confirmed, setConfirmed] = useState(false);
  const device = plan.devices.find(d => d.id === selected);
  const connection = plan.connections.find(c => c.id === selected);
  const circuit = plan.circuits.find(c => c.id === selected);
  useEffect(() => {
    if (connection) { setDraft({ circuitId: connection.circuitId, from: connection.from, to: connection.to, kind: connection.kind, via: connection.via }); setConfirmed(false); }
    else { setDraft(emptyLink); setConfirmed(false); }
  }, [selected]);
  const patchDevice = (patch: Partial<Device>) => device && apply({ ...plan, devices: plan.devices.map(d => d.id === device.id ? { ...d, ...patch } : d) });
  const field = (label: string, value: number, patch: (n: number) => void) => <label className="text-sm">{label}<Input type="number" step="any" value={value} onChange={e => patch(Number(e.target.value))} /></label>;
  const patchDraft = (patch: Partial<typeof draft>) => { setDraft(d => ({ ...d, ...patch })); setConfirmed(false); };
  const saveLink = () => {
    const id = connection?.id ?? nextId(plan, 'LI');
    const next: Connection = { id, ...draft, confirmed: true };
    if (apply({ ...plan, connections: connection ? plan.connections.map(c => c.id === id ? next : c) : [...plan.connections, next] })) { onSelect(id); setConfirmed(false); }
  };
  return <div className="space-y-4">
    <Panel><h2 className="mb-3 font-semibold">Bibliothèque d’équipements</h2><p className="mb-3 text-sm text-muted-foreground">Choisissez un équipement puis touchez le plan. Symboles fonctionnels originaux documentés ci-dessous, pas des symboles normalisés certifiés ni des dimensions constructeur. Aucun raccordement n’est créé par placement ou proximité.</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{DEVICE_LIBRARY.map(item => <div key={item.kind} className="rounded-lg border p-3"><Button className="h-auto max-w-full whitespace-normal" variant="outline" onClick={() => onPlace(item.kind)}>Placer {item.name}</Button><p className="mt-2 text-xs text-muted-foreground">{item.mark} · {item.description}</p></div>)}</div></Panel>
    <Panel><h2 className="mb-3 font-semibold">Équipements et propriétés</h2><div className="mb-3 flex flex-wrap gap-2">{plan.devices.map(d => <Button key={d.id} size="sm" variant={selected === d.id ? 'default' : 'outline'} onClick={() => onSelect(d.id)}>{d.id} · {d.name || DEVICE_LIBRARY.find(k => k.kind === d.kind)?.name}</Button>)}</div>
      {!device && <p className="text-sm text-muted-foreground">Sélectionnez un équipement dans le plan ou dans cette liste.</p>}
      {device && <><h3 className="mb-3 font-medium">Équipement {device.id}</h3><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <label className="text-sm">Désignation de l’équipement<Input value={device.name} maxLength={80} onChange={e => patchDevice({ name: e.target.value })} /></label>
        {field('Position X de l’équipement (m)', device.x, x => patchDevice({ x }))}{field('Position Y de l’équipement (m)', device.y, y => patchDevice({ y }))}{field('Hauteur de l’équipement (m)', device.elevation, elevation => patchDevice({ elevation }))}{field('Orientation de l’équipement (°)', device.rotation, rotation => patchDevice({ rotation }))}
        <label className="text-sm">Pièce de l’équipement<select className="field-select" value={device.roomId ?? ''} onChange={e => patchDevice({ roomId: e.target.value || null })}><option value="">Non affectée</option>{plan.rooms.map(r => <option key={r.id} value={r.id}>{r.id} · {r.name}</option>)}</select></label>
        <label className="text-sm">Circuit de l’équipement<select className="field-select" value={device.circuitId ?? ''} onChange={e => patchDevice({ circuitId: e.target.value || null })}><option value="">Non affecté</option>{plan.circuits.map(c => <option key={c.id} value={c.id}>{c.id} · {c.name}</option>)}</select></label>
        <label className="text-sm sm:col-span-2">Propriétés et observations<Input value={device.notes} maxLength={500} onChange={e => patchDevice({ notes: e.target.value })} /></label>
      </div><p className="mt-3 text-xs text-muted-foreground">Modifier le circuit d’un équipement déjà relié nécessite d’abord de retirer ses liaisons. Supprimer l’équipement retire uniquement ses liaisons incidentes.</p><Button className="mt-3" variant="outline" onClick={() => { if (apply(removeElement(plan, device.id))) onSelect(''); }}>Supprimer l’équipement {device.id}</Button></>}
    </Panel>
    <Panel><h2 className="mb-3 font-semibold">Circuits du plan</h2><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"><label className="text-sm">Nom du nouveau circuit<Input value={circuitName} maxLength={80} onChange={e => setCircuitName(e.target.value)} /></label><label className="text-sm">Catégorie du nouveau circuit<select className="field-select" value={category} onChange={e => setCategory(e.target.value as typeof category)}>{CIRCUIT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label><Button className="self-end" disabled={!circuitName.trim()} onClick={() => { const id = nextId(plan, 'C'); if (apply({ ...plan, circuits: [...plan.circuits, { id, name: circuitName, category, source: null }] })) { setCircuitName(''); onSelect(id); } }}>Ajouter le circuit</Button></div>
      <ul className="mt-4 space-y-3">{plan.circuits.map(c => <li key={c.id} className="rounded-lg border p-3"><Button variant="ghost" className="h-auto max-w-full whitespace-normal" onClick={() => onSelect(c.id)}>{c.id} · {c.name} · {c.category}</Button><p className="mt-2 text-sm">Équipements : {plan.devices.filter(d => d.circuitId === c.id).map(d => d.name || d.id).join(', ') || 'aucun'}</p>{c.source && <p className="mt-2 text-xs text-muted-foreground">Référence au document {c.source.documentId} · départ {c.source.circuitId}. Aucun paramètre de protection copié.</p>}</li>)}</ul>
      {circuit && <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm">Nom du circuit sélectionné<Input maxLength={80} value={circuit.name} onChange={e => apply({ ...plan, circuits: plan.circuits.map(c => c.id === circuit.id ? { ...c, name: e.target.value } : c) })} /></label><label className="text-sm">Catégorie du circuit sélectionné<select className="field-select" value={circuit.category} onChange={e => apply({ ...plan, circuits: plan.circuits.map(c => c.id === circuit.id ? { ...c, category: e.target.value as typeof category } : c) })}>{CIRCUIT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label><p className="text-xs text-muted-foreground sm:col-span-2">Supprimer un circuit retire ses liaisons et libère l’affectation de ses équipements ; les équipements restent placés.</p><Button variant="outline" onClick={() => { if (apply(removeElement(plan, circuit.id))) onSelect(''); }}>Supprimer le circuit {circuit.id}</Button></div>}
    </Panel>
    <Panel><h2 className="mb-3 font-semibold">Liaisons et cheminements validés</h2><p className="mb-3 text-sm text-muted-foreground">Affectez d’abord les deux équipements au même circuit. Ces traits déclarent des relations ou parcours : aucun fil, conducteur N/PE, navette de va-et-vient ou raccordement interne n’est déduit automatiquement.</p>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Circuit de la liaison<select className="field-select" value={draft.circuitId} onChange={e => patchDraft({ circuitId: e.target.value, from: '', to: '' })}><option value="">Choisir un circuit</option>{plan.circuits.map(c => <option key={c.id} value={c.id}>{c.id} · {c.name}</option>)}</select></label><label className="text-sm">Type de liaison<select className="field-select" value={draft.kind} onChange={e => patchDraft({ kind: e.target.value as Connection['kind'] })}><option value="commande">Commande</option><option value="alimentation">Alimentation déclarée</option><option value="cheminement">Cheminement déclaré</option></select></label>{(['from', 'to'] as const).map((key, i) => <label key={key} className="text-sm">{i === 0 ? 'Équipement de départ' : 'Équipement d’arrivée'}<select className="field-select" value={draft[key]} onChange={e => patchDraft({ [key]: e.target.value })}><option value="">Choisir un équipement</option>{plan.devices.filter(d => d.circuitId === draft.circuitId).map(d => <option key={d.id} value={d.id}>{d.id} · {d.name || DEVICE_LIBRARY.find(k => k.kind === d.kind)?.name}</option>)}</select></label>)}</div>
      <div className="mt-3 space-y-3">{draft.via.map((p, index) => <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" key={index}>{field(`Point intermédiaire ${index + 1} X (m)`, p.x, x => patchDraft({ via: draft.via.map((v, i) => i === index ? { ...v, x } : v) }))}{field(`Point intermédiaire ${index + 1} Y (m)`, p.y, y => patchDraft({ via: draft.via.map((v, i) => i === index ? { ...v, y } : v) }))}<Button className="self-end" variant="outline" onClick={() => patchDraft({ via: draft.via.filter((_, i) => i !== index) })}>Retirer le point {index + 1}</Button></div>)}</div>
      <Button className="mt-3" variant="outline" disabled={draft.via.length >= 50} onClick={() => patchDraft({ via: [...draft.via, { x: 0, y: 0 }] })}>Ajouter un point intermédiaire</Button>
      <label className="my-4 flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />Je valide explicitement cette liaison et son parcours.</label><Button disabled={!confirmed || !draft.circuitId || !draft.from || !draft.to} onClick={saveLink}>{connection ? 'Mettre à jour la liaison' : 'Créer la liaison validée'}</Button>
      <ul className="mt-4 space-y-3">{plan.connections.map(c => <li className="rounded-lg border p-3" key={c.id}><Button variant="ghost" onClick={() => onSelect(c.id)}>{c.id} · {c.circuitId} · {c.kind} · {c.from} → {c.to}</Button><p className="mt-2 text-xs text-muted-foreground">Longueur géométrique horizontale : {measure(plan, connectionLength(c, plan.devices))} ; hors descentes, réserve et quantité d’achat.</p><Button size="sm" className="mt-2" variant="outline" onClick={() => { if (apply(removeElement(plan, c.id))) onSelect(''); }}>Supprimer la liaison {c.id}</Button></li>)}</ul>
    </Panel>
  </div>;
}