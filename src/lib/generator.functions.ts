import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generatorInputSchema } from "@/lib/generator-input";

export const generateProposal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(generatorInputSchema)
  .handler(async ({ data, context }) => {
    const { data: isPro, error } = await context.supabase.rpc("is_pro", { _user_id: context.userId });
    if (error) throw new Error("Impossible de vérifier l’accès PRO. Réessayez.");
    const { generatorForAccess } = await import("@/lib/generator.server");
    return generatorForAccess(isPro, data);
  });
