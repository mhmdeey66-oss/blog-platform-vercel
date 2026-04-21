import "server-only";

import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";

import { getProfile, type UserProfile } from "./getProfile";

export async function requireProfile(
  supabase: SupabaseClient,
  userId: string,
): Promise<UserProfile> {
  const profile = await getProfile(supabase, userId);
  if (!profile) {
    redirect("/login");
  }
  return profile;
}

