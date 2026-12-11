import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth, useSubscription } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { TRIAL_DAYS } from "@/lib/plan";

const date = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/** État de l'abonnement et démarrage de l'essai. Aucun paiement n'est encaissé ni simulé. */
export function PlanStatus() {
  const { user, ready } = useAuth();
  const { subscription, isPro, loading } = useSubscription();
  const queryClient = useQueryClient();
  const start = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("start_trial");
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["subscription"] });
      toast.success(`Votre essai gratuit de ${TRIAL_DAYS} jours a commencé.`);
    },
    onError: () => toast.error("L'essai n'a pas pu démarrer. Réessayez."),
  });

  if (!ready || loading) return <p className="text-sm text-muted-foreground">Chargement…</p>;
  if (!user)
    return (
      <Button asChild><Link to="/auth">Créer un compte pour démarrer l'essai</Link></Button>
    );
  const until = subscription?.pro_until && new Date(subscription.pro_until) > new Date() ? subscription.pro_until : subscription?.trial_ends_at;
  if (isPro && until)
    return (
      <p role="status" className="rounded-lg bg-success-soft p-3 text-sm font-medium text-success">
        Accès PRO actif jusqu'au {date(until)}.
      </p>
    );
  if (subscription?.trial_started_at)
    return (
      <p role="status" className="rounded-lg bg-warning-soft p-3 text-sm text-foreground">
        Votre essai gratuit est terminé. Le paiement par Wave et Orange Money n'est pas encore disponible : l'abonnement PRO pourra être souscrit dès son ouverture. Vos projets restent consultables.
      </p>
    );
  return (
    <Button disabled={start.isPending} onClick={() => start.mutate()}>
      Démarrer l'essai gratuit de {TRIAL_DAYS} jours
    </Button>
  );
}
