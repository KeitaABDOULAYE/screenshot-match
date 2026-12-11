import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/app-shell";
import { PlanStatus } from "@/components/plan-status";
import { ProfileFields } from "@/components/profile-fields";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { PRO_PRICE_FCFA } from "@/lib/plan";
import { profileQuery } from "@/lib/projects";

export const Route = createFileRoute("/_authenticated/compte")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  head: () => ({ meta: [{ title: "Mon compte — XYNERGIX CI" }, { name: "robots", content: "noindex" }] }),
  component: Page,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Page() {
  const { data } = useSuspenseQuery(profileQuery);
  const { user } = useAuth();
  const signOut = useSignOut();
  const queryClient = useQueryClient();
  const [v, setV] = useState({ full_name: data?.full_name ?? "", profession: data?.profession ?? "", experience_level: data?.experience_level ?? "" });
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("no user");
      const { error } = await supabase.from("profiles").upsert({ id: user.id, ...v });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profil enregistré.");
    },
    onError: () => toast.error("Le profil n'a pas pu être enregistré."),
  });
  return (
    <div>
      <PageHeader eyebrow="Compte" title="Mon compte" description={user?.email ?? ""}>
        <Button variant="outline" onClick={() => void signOut()}><LogOut /> Se déconnecter</Button>
      </PageHeader>
      <div className="grid gap-5 md:grid-cols-2">
        <Panel>
          <h2 className="mb-4 text-lg font-semibold">Profil</h2>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <ProfileFields value={v} onChange={setV} />
            <Button type="submit" disabled={save.isPending}>Enregistrer le profil</Button>
          </form>
        </Panel>
        <Panel className="h-fit">
          <h2 className="text-lg font-semibold">Abonnement</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">XYNERGIX CI PRO : {PRO_PRICE_FCFA.toLocaleString("fr-FR")} FCFA par mois. Projets, historique et export PDF.</p>
          <PlanStatus />
        </Panel>
      </div>
    </div>
  );
}
