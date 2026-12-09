import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-xl border bg-card p-8 text-center">
      <h1 className="text-xl font-semibold">Le chargement a échoué</h1>
      <p className="mt-2 text-sm text-muted-foreground">Vérifiez votre connexion puis réessayez.</p>
      <Button
        className="mt-4"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Réessayer
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="rounded-xl border bg-card p-8 text-center">
      <h1 className="text-xl font-semibold">Élément introuvable</h1>
      <p className="mt-2 text-sm text-muted-foreground">Ce contenu n'existe pas ou a été supprimé.</p>
      <Button className="mt-4" asChild>
        <Link to="/">Retour à l'accueil</Link>
      </Button>
    </div>
  );
}
