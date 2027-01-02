import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/app-shell";
import { ProjectForm } from "@/components/project-form";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { projectsQuery, type Installation } from "@/lib/projects";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/projets/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery),
  head: () => ({ meta: [...seo("Projets", "Créez un projet électrique avec une identification détaillée, des calculs et un devis.").meta, { name: "robots", content: "noindex" }] }),
  component: Page,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Page() {
  const { data: projects } = useSuspenseQuery(projectsQuery);
  const { isPro, loading } = useSubscription();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const create = useMutation({
    mutationFn: async (v: { name: string; description: string; installation: Installation }) => {
      const { data, error } = await supabase
        .from("projects")
        .insert({ name: v.name, description: v.description, installation: v.installation as unknown as NonNullable<Json> })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      await navigate({ to: "/projets/$id", params: { id } });
    },
    onError: () => toast.error("Le projet n'a pas pu être créé. Vérifiez que votre accès PRO est actif."),
  });
  return (
    <div>
      <PageHeader eyebrow="Projets" title="Projets et historique" description="Créez un projet, enregistrez-y vos calculs et retrouvez vos anciens projets." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel className="h-fit">
          <h2 className="mb-4 text-lg font-semibold">Nouveau projet électrique</h2>
          {loading ? (
            <p className="text-sm text-muted-foreground">Chargement…</p>
          ) : isPro ? (
            <ProjectForm initial={{ name: "", description: "", installation: {} }} submitLabel="Créer le projet" disabled={create.isPending} onSubmit={(v) => create.mutate(v)} />
          ) : (
            <div>
              <p className="text-sm text-muted-foreground">La gestion des projets fait partie de XYNERGIX CI PRO. Un essai gratuit de 7 jours est disponible.</p>
              <Button className="mt-4" asChild><Link to="/abonnement"><Crown /> Voir l'abonnement PRO</Link></Button>
            </div>
          )}
        </Panel>
        <section aria-labelledby="history">
          <h2 id="history" className="mb-3 text-lg font-semibold">Historique</h2>
          {projects.length === 0 ? (
            <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Aucun projet pour le moment.</p>
          ) : (
            <ul className="space-y-3">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link to="/projets/$id" params={{ id: p.id }} className="block rounded-xl border bg-card p-4 shadow-card transition-colors hover:border-primary">
                    <span className="block truncate font-display text-base font-semibold">{p.name}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {p.calculations[0]?.count ?? 0} calcul(s) · modifié le {new Date(p.updated_at).toLocaleDateString("fr-FR")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
