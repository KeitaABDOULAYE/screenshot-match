import type { ReportDrawing } from './calc/types';
/** Capture only app-generated diagrams, not decorative icons or remote media. Called in browser events. */
export function captureReportDrawings(root:HTMLElement|null):ReportDrawing[]{
 if(!root)return [];
 return Array.from(root.querySelectorAll<SVGSVGElement>('svg[role="img"]')).map(svg=>{
   const clone=svg.cloneNode(true) as SVGSVGElement;
   clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
   clone.setAttribute('color',getComputedStyle(svg).color||'#0f1b46');
   clone.removeAttribute('class');
   return {title:svg.getAttribute('aria-label')||'Dessin déclaré',svg:new XMLSerializer().serializeToString(clone)};
 });
}
/** Scale-independent page tiles keep schematic text legible; no silent downscaling to one page. */
export function drawingTiles(width:number,height:number){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width>12000||height>16000)throw new Error('Dimensions du dessin incompatibles avec le PDF.');
 const pageWidth=1250,pageHeight=950;
 const tiles=[];
 for(let y=0;y<height;y+=pageHeight)for(let x=0;x<width;x+=pageWidth)tiles.push({x,y,width:Math.min(pageWidth,width-x),height:Math.min(pageHeight,height-y)});
 if(tiles.length>80)throw new Error('Dessin trop étendu pour le PDF ; exportez le SVG.');
 return tiles;
}
/** Untrusted stored snapshots must remain self-contained SVGs, never requests to external URLs. */
export function validatedDrawingSvg(raw:string){
 if(raw.length>3_000_000)throw new Error('Dessin trop volumineux pour le PDF.');
 const dom=new DOMParser().parseFromString(raw,'image/svg+xml');
 const svg=dom.documentElement;
 if(svg.localName!=='svg'||dom.querySelector('parsererror')||dom.querySelector('script,foreignObject,iframe,object,embed,image,style,animate,animateMotion,animateTransform,set,use'))throw new Error('Dessin non pris en charge ; rouvrez-le dans son éditeur.');
 for(const el of [svg,...Array.from(svg.querySelectorAll('*'))])for(const a of Array.from(el.attributes))if(/^on/i.test(a.name)||/href$/i.test(a.name)||/url\s*\(/i.test(a.value))throw new Error('Le dessin doit être autonome et sans contenu actif.');
 const width=Number(svg.getAttribute('width')),height=Number(svg.getAttribute('height'));
 const tiles=drawingTiles(width,height);
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
 svg.setAttribute('color',svg.getAttribute('color')||'#0f1b46');
 return {svg:new XMLSerializer().serializeToString(svg),width,height,tiles};
}
export async function drawingPngTiles(drawing:ReportDrawing){
 const safe=validatedDrawingSvg(drawing.svg);
 const result:{png:string;width:number;height:number;x:number;y:number}[]=[];
 // Decode bounded page-sized SVG viewports, never a huge full-image bitmap.
 for(const tile of safe.tiles){
  const dom=new DOMParser().parseFromString(safe.svg,'image/svg+xml');const svg=dom.documentElement;
  svg.setAttribute('width',String(tile.width));svg.setAttribute('height',String(tile.height));svg.setAttribute('viewBox',`${tile.x} ${tile.y} ${tile.width} ${tile.height}`);
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
  try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=Math.ceil(tile.width*1.5);canvas.height=Math.ceil(tile.height*1.5);const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Impossible de préparer le dessin PDF.');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);result.push({...tile,png:canvas.toDataURL('image/png')});}finally{URL.revokeObjectURL(url);}
 }
 return result;
}
