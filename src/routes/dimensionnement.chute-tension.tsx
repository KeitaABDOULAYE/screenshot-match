import { createFileRoute } from "@tanstack/react-router";

import { CalcPage } from "@/components/calc/calc-page";
import { voltageDropDef } from "@/lib/calc/voltage-drop";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/chute-tension")({
  head: () => seo("Calcul de chute de tension", "Chute de tension en monophasé et triphasé, en volts et en pourcentage, comparée à la limite."),
  component: Page,
});

function Page() {
  return <CalcPage def={voltageDropDef} />;
}
