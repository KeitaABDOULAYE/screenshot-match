import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app-shell";
import { GoogleButton } from "@/components/google-button";
import { ProfileFields, type ProfileValues } from "@/components/profile-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/auth")({
  head: () => seo("Connexion et inscription", "Connectez-vous ou créez votre compte XYNERGIX CI pour enregistrer vos projets électriques."),
  component: Page,
});

type Mode = "signin" | "signup" | "forgot";

function Page() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [profile, setProfile] = useState<ProfileValues>({ full_name: "", profession: "", experience_level: "" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  if (user)
    return (
      <Panel className="mx-auto max-w-md text-center">
        <h1 className="text-xl font-semibold">Vous êtes connecté</h1>
        <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button asChild><Link to="/projets">Mes projets</Link></Button>
          <Button variant="outline" asChild><Link to="/compte">Mon compte</Link></Button>
        </div>
      </Panel>
    );

  const submit = async () => {
    setBusy(true);
    setNotice("");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { toast.error("E-mail ou mot de passe incorrect, ou adresse non confirmée."); return; }
        await navigate({ to: "/projets" });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: profile },
        });
        if (error) { toast.error("L'inscription a échoué. Vérifiez l'adresse et choisissez un mot de passe plus robuste."); return; }
        if (data.session) await navigate({ to: "/projets" });
        else setNotice("Compte créé. Ouvrez l'e-mail de confirmation que nous venons d'envoyer pour activer votre compte.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) { toast.error("L'envoi a échoué. Réessayez dans un instant."); return; }
        setNotice("Si un compte existe pour cette adresse, un e-mail de réinitialisation vient d'être envoyé.");
      }
    } finally {
      setBusy(false);
    }
  };

  const tab = (m: Mode, label: string) => (
    <button type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setNotice(""); }} className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${mode === m ? "bg-navy text-navy-foreground" : "text-muted-foreground"}`}>
      {label}
    </button>
  );

  return (
    <Panel className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold">{mode === "forgot" ? "Mot de passe oublié" : "Votre compte XYNERGIX CI"}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Les calculs sont accessibles sans compte. Le compte sert à enregistrer vos projets.</p>
      {mode !== "forgot" && (
        <div className="mt-4 flex gap-1 rounded-lg border p-1">
          {tab("signin", "Connexion")}
          {tab("signup", "Inscription")}
        </div>
      )}
      <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {mode === "signup" && <ProfileFields value={profile} onChange={setProfile} />}
        <div>
          <Label htmlFor="auth-email" className="mb-1.5 block">Adresse e-mail</Label>
          <Input id="auth-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode !== "forgot" && (
          <div>
            <Label htmlFor="auth-password" className="mb-1.5 block">Mot de passe</Label>
            <Input id="auth-password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        )}
        {notice && <p role="status" className="rounded-lg bg-success-soft p-3 text-sm text-success">{notice}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === "signin" ? "Se connecter" : mode === "signup" ? "Créer mon compte" : "Envoyer le lien"}
        </Button>
      </form>
      <button type="button" className="mt-3 text-sm font-medium text-primary hover:underline" onClick={() => { setMode(mode === "forgot" ? "signin" : "forgot"); setNotice(""); }}>
        {mode === "forgot" ? "Retour à la connexion" : "Mot de passe oublié ?"}
      </button>
      {mode !== "forgot" && (
        <>
          <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
          </div>
          <GoogleButton />
        </>
      )}
    </Panel>
  );
}
