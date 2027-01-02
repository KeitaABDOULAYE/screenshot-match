import { createFileRoute } from '@tanstack/react-router';
import { CalcPage } from '@/components/calc/calc-page';
import { IndustrialEditor } from '@/components/industrial-drawing';
import { industrialDef } from '@/lib/calc/industrial';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/schemas-industriels')({
  head: () => seo('Schémas industriels · démarrage direct', 'Représentez la commande et la puissance d’un moteur triphasé, ses raccordements et son auto-maintien dans un modèle pédagogique modifiable.'),
  component: Page,
});
function Page() {
  return <CalcPage def={industrialDef} visualization={(values, update) => <IndustrialEditor values={values} update={update} />} />;
}