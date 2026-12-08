import { createFileRoute } from "@tanstack/react-router";

import { CalcPage } from "@/components/calc/calc-page";
import { protectionDef } from "@/lib/calc/protection";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/protections")({
  head: () => seo("Dimensionnement des protections", "Calibre, courbe de déclenchement, différentiel et coordination entre câble et protection."),
  component: Page,
});

function Page() {
  return <CalcPage def={protectionDef} />;
}
