import { createFileRoute } from '@tanstack/react-router';
import { CalcPage } from '@/components/calc/calc-page';
import { FreeSchemaEditor } from '@/components/free-schema-editor';
import { freeSchemaDef } from '@/lib/calc/free-schema';
import { seo } from '@/lib/seo';
export const Route=createFileRoute('/schemas-libres')({head:()=>seo('Édition libre des schémas','Ajoutez des composants, documentez leurs bornes et connectez chaque conducteur explicitement. Schéma symbolique modifiable, sans conformité automatique.'),component:Page});
function Page(){return <CalcPage def={freeSchemaDef} visualization={(values,update)=><FreeSchemaEditor values={values} update={update}/>}/>;}
