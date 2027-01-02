import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { CalcPage } from '@/components/calc/calc-page';
import { IndustrialEditor } from '@/components/industrial-drawing';
import { industrialDef } from '@/lib/calc/industrial';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/schemas-industriels')({
  validateSearch: z.object({ vue: z.string().optional() }),
  head: () => seo('Schémas industriels · démarrage direct', 'Représentez la commande et la puissance d’un moteur triphasé, ses raccordements et son auto-maintien dans un modèle pédagogique modifiable.'),
  component: Page,
});
function Page() {
  const { vue } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <CalcPage def={industrialDef} visualization={(values, update) => <IndustrialEditor values={values} update={update} wiring={vue === 'cablage'} onViewChange={wiring => void navigate({ to: '.', search: { vue: wiring ? 'cablage' : undefined }, replace: true })} />} />;
}