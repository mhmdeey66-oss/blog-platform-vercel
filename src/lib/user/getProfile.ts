import type { SupabaseClient } from "@supabase/supabase-js";

export type UserRole = "author" | "viewer" | "admin";

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export async function getProfile(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("users")
    .select("id,name,email,role")
    .eq("id", userId)
    .maybeSingle<UserProfile>();

  if (error) {
    // If RLS blocks, treat as missing profile.
    return null;
  }

  return data ?? null;
}

