import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Nouveau mot de passe — XYNERGIX CI" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Panel className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold">Nouveau mot de passe</h1>
      {ready && !user ? (
        <p className="mt-3 text-sm text-muted-foreground">Ce lien n'est plus valide. Demandez un nouveau lien depuis la page de connexion.</p>
      ) : (
        <form
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const { error } = await supabase.auth.updateUser({ password });
            setBusy(false);
            if (error) { toast.error("Le mot de passe n'a pas pu être modifié. Choisissez-en un plus robuste."); return; }
            toast.success("Mot de passe modifié.");
            await navigate({ to: "/compte" });
          }}
        >
          <div>
            <Label htmlFor="new-password" className="mb-1.5 block">Nouveau mot de passe</Label>
            <Input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy || !ready}>Enregistrer</Button>
        </form>
      )}
    </Panel>
  );
}
