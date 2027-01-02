import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { buildReportsPdf, type ReportsPdfOptions } from '@/lib/pdf';
export function ReportPdfButton({options,label='Préparer le PDF',disabled=false}:{options:()=>ReportsPdfOptions;label?:string;disabled?:boolean}){
 const [file,setFile]=useState<{blob:Blob;name:string}|null>(null),[busy,setBusy]=useState(false);
 const version=useRef(options);version.current=options;
 useEffect(()=>{setFile(null);},[options]);
 const prepare=async()=>{const current=options;setBusy(true);try{const opts=current();const blob=await buildReportsPdf(opts);if(version.current===current)setFile({blob,name:opts.filename});}catch{toast.error('Le PDF n’a pas pu être préparé. Vérifiez les dessins ou exportez leur SVG.');}finally{setBusy(false);}};
 const download=async()=>{if(!file)return;const f=new File([file.blob],file.name,{type:'application/pdf'});if(matchMedia('(pointer: coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:file.name});return;}catch(e){if((e as DOMException).name==='AbortError')return;}}const url=URL.createObjectURL(file.blob),a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 return <Button variant="outline" disabled={disabled||busy} onClick={()=>file?void download():void prepare()}>{busy?'Préparation du PDF…':file?'Télécharger le PDF prêt':label}</Button>;
}
