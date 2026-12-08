import { createFileRoute } from "@tanstack/react-router";

import { CalcPage } from "@/components/calc/calc-page";
import { cableDef } from "@/lib/calc/cable";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/cables")({
  head: () => seo("Dimensionnement des câbles", "Calculez la section normalisée d'un câble : courant admissible, mode de pose, température et chute de tension."),
  component: Page,
});

function Page() {
  return <CalcPage def={cableDef} />;
}
