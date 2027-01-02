import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { CalcPage } from '@/components/calc/calc-page';
import { DriveEditor } from '@/components/drive-editor';
import { driveDef } from '@/lib/calc/drive';
import { seo } from '@/lib/seo';
export const Route = createFileRoute('/schemas-variateur')({
  validateSearch: z.object({ vue: z.string().optional() }),
  head: () => seo('Schéma industriel · variateur', 'Entrée triphasée et sortie moteur distinctes, PE et notices à documenter. Modèle pédagogique sans sélection automatique ni simulation.'),
  component: Page,
});
function Page() {
  const { vue } = Route.useSearch(); const navigate = Route.useNavigate();
  return <CalcPage def={driveDef} visualization={(values, update) => <DriveEditor values={values} update={update} wiring={vue === 'cablage'} onViewChange={w => void navigate({ to: '.', search: { vue: w ? 'cablage' : undefined }, replace: true })} />} />;
}
