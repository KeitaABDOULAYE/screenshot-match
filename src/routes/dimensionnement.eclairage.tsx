import { createFileRoute } from "@tanstack/react-router";

import { CalcPage } from "@/components/calc/calc-page";
import { lightingDef } from "@/lib/calc/lighting";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/eclairage")({
  head: () => seo("Dimensionnement de l'éclairage", "Nombre de luminaires et puissance totale d'un local par la méthode du flux."),
  component: Page,
});

function Page() {
  return <CalcPage def={lightingDef} />;
}
