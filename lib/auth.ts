import "server-only";
import { createSessionClient } from "@/lib/supabase/session";
import { createServiceClient } from "@/lib/supabase/admin";
import { isAdminMember } from "@/lib/admin-logic";

export async function requireAdmin() {
  const session = await createSessionClient();
  if (!session) return { authorized: false as const, reason: "not_configured" as const };
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return { authorized: false as const, reason: "unauthenticated" as const };
  const service = createServiceClient();
  const { data, error: adminError } = await service
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (adminError) throw new Error(`Could not verify admin access: ${adminError.message}`);
  return isAdminMember(user.id, data)
    ? { authorized: true as const, user, service }
    : { authorized: false as const, reason: "forbidden" as const };
}
