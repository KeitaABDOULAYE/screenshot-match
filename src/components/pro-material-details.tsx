import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth,useSubscription } from '@/hooks/use-auth';
import { getProMaterial } from '@/lib/materials.functions';
export function ProMaterialDetails({slug,name}:{slug:string;name:string}){
 const [open,setOpen]=useState(false);const {user}=useAuth();const {isPro,loading}=useSubscription();const fetchDetails=useServerFn(getProMaterial);
 const result=useQuery({queryKey:['pro-material',slug,user?.id],queryFn:()=>fetchDetails({data:{slug}}),enabled:open&&!!user&&isPro,retry:false});
 return <div className="mt-4"><Button variant="outline" size="sm" onClick={()=>setOpen(!open)}>{open?'Fermer':'Ouvrir'} la fiche détaillée · {name}</Button>{open&&<section aria-label={`Fiche détaillée · ${name}`} className="mt-3 rounded-lg border p-3">
 {loading||result.isFetching?<p role="status">Vérification de l’accès et chargement de la fiche…</p>:!isPro||result.data?.denied?<><h4 className="font-semibold">Réservé à XYNERGIX CI PRO</h4><p className="mt-2 text-sm">Cet aperçu est gratuit. Fonction, principe, critères de choix, installation et précautions sont détaillés pour les abonnés actifs et les essais en cours. Les caractéristiques exactes restent celles du fabricant.</p><Button variant="outline" size="sm" asChild className="mt-3"><Link to="/abonnement">Découvrir l’abonnement PRO</Link></Button></>:result.isError?<><p role="alert">La fiche détaillée n’a pas pu être chargée.</p><Button variant="outline" size="sm" onClick={()=>void result.refetch()}>Réessayer la fiche</Button></>:result.data?.details?<>{result.data.details.sections.map(s=><div key={s.heading} className="mb-4"><h4 className="font-semibold">{s.heading}</h4>{s.paragraphs.map(p=><p key={p} className="mt-2 text-sm">{p}</p>)}</div>)}<h4 className="font-semibold">Références et limites</h4><ul className="mt-2 list-disc pl-5 text-sm">{result.data.details.references.map(r=><li key={r}>{r}</li>)}</ul></>:<p>Fiche indisponible.</p>}
 </section>}</div>;
}
