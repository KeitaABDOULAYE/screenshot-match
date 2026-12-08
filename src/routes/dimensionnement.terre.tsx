import { createFileRoute } from "@tanstack/react-router";

import { CalcPage } from "@/components/calc/calc-page";
import { earthDef } from "@/lib/calc/earthing";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/terre")({
  head: () => seo("Mise à la terre", "Estimez la résistance d'une prise de terre et vérifiez la condition de sécurité avec le différentiel."),
  component: Page,
});

function Page() {
  return <CalcPage def={earthDef} />;
}
