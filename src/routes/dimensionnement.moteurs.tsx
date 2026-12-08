import { createFileRoute } from "@tanstack/react-router";

import { CalcPage } from "@/components/calc/calc-page";
import { motorDef } from "@/lib/calc/motor";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/moteurs")({
  head: () => seo("Dimensionnement des moteurs", "Intensité nominale d'un moteur, choix des protections et section du câble d'alimentation."),
  component: Page,
});

function Page() {
  return <CalcPage def={motorDef} />;
}
