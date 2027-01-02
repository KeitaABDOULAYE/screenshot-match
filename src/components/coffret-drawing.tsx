import { forwardRef } from 'react';
import type { CoffretValues } from '@/lib/calc/coffret';

export function coffretDimensions(values: CoffretValues) {
  return { width: 80 + Math.min(36, Math.max(1, values.perRow || 1)) * 28, height: 90 + Math.min(8, Math.max(1, values.rows || 1)) * 110 };
}
export const CoffretDrawing = forwardRef<SVGSVGElement, { values: CoffretValues }>(function CoffretDrawing({ values }, ref) {
  const { width, height } = coffretDimensions(values);
  return (
                  <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label="Vue de face du coffret électrique" className="text-navy" fontFamily="sans-serif">
                    <rect x={8} y={8} width={width - 16} height={height - 16} rx={12} fill="white" stroke="currentColor" strokeWidth={2} />
                    <text x={24} y={32} fill="currentColor" fontSize={14} fontWeight="bold" textLength={width < 360 ? width - 48 : undefined} lengthAdjust="spacingAndGlyphs">XYNERGIX CI · {values.enclosure}</text>
                    {Array.from({ length: Math.min(8, Math.max(1, values.rows || 1)) }, (_, i) => <g key={i}>
                      <text x={18} y={98 + i * 110} fill="currentColor" fontSize={11}>R{i + 1}</text>
                      <rect x={40} y={78 + i * 110} width={width - 80} height={44} fill="none" stroke="currentColor" strokeOpacity={0.3} />
                      {Array.from({ length: Math.min(36, Math.max(1, values.perRow || 1)) }, (_, j) => <g key={j}><line x1={40 + j * 28} y1={65 + i * 110} x2={40 + j * 28} y2={138 + i * 110} stroke="currentColor" strokeOpacity={0.15} /><text x={54 + j * 28} y={151 + i * 110} textAnchor="middle" fontSize={9} fill="currentColor">{j + 1}</text></g>)}
                    </g>)}
                    {values.devices.filter((d) => d.row <= values.rows && d.start <= values.perRow && d.modules > 0).map((d) => {
                      const x = 40 + (d.start - 1) * 28, y = 65 + (d.row - 1) * 110;
                      const w = Math.min(d.modules, values.perRow - d.start + 1) * 28;
                      return <g key={d.id}><title>{`${d.id} · ${d.name} · ${d.reference} · ${d.characteristics}`}</title><rect x={x + 1} y={y} width={w - 2} height={73} rx={3} fill="white" stroke="currentColor" strokeWidth={2} /><text x={x + w / 2} y={y + 20} textAnchor="middle" fontSize={10} fill="currentColor">{d.id}</text><rect x={x + w / 2 - 5} y={y + 30} width={10} height={16} rx={2} fill="currentColor" /><text x={x + w / 2} y={y + 62} textAnchor="middle" fontSize={9} fill="currentColor">{d.modules} M</text></g>;
                    })}
                    <text x={24} y={height - 18} fontSize={10} fill="currentColor" textLength={width < 360 ? width - 48 : undefined} lengthAdjust="spacingAndGlyphs">Implantation géométrique uniquement · à vérifier</text>
                  </svg>
  );
});
