import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { CalcPage } from '@/components/calc/calc-page';
import { ReversingEditor } from '@/components/reversing-editor';
import { reversingDef } from '@/lib/calc/reversing';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/schemas-inversion')({
  validateSearch: z.object({ vue: z.string().optional() }),
  head: () => seo('Schéma industriel · inversion de sens', 'Deux contacteurs, permutation des phases, commande, auto-maintien et verrouillages documentés. Modèle pédagogique sans simulation électrique.'),
  component: Page,
});
function Page() {
  const { vue } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <CalcPage def={reversingDef} visualization={(values, update) => <ReversingEditor values={values} update={update} wiring={vue === 'cablage'} onViewChange={w => void navigate({ to: '.', search: { vue: w ? 'cablage' : undefined }, replace: true })} />} />;
}
