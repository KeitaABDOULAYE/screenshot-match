import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { CalcPage } from '@/components/calc/calc-page';
import { StarDeltaEditor } from '@/components/star-delta-editor';
import { starDeltaDef } from '@/lib/calc/star-delta';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/schemas-etoile-triangle')({
  validateSearch: z.object({ vue: z.string().optional() }),
  head: () => seo('Schéma industriel · étoile-triangle', 'Six bornes moteur, étoile, triangle, temporisation à transition ouverte et verrouillages à documenter. Modèle pédagogique sans simulation.'),
  component: Page,
});
function Page() {
  const { vue } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <CalcPage def={starDeltaDef} visualization={(values, update) => <StarDeltaEditor values={values} update={update} wiring={vue === 'cablage'} onViewChange={w => void navigate({ to: '.', search: { vue: w ? 'cablage' : undefined }, replace: true })} />} />;
}
