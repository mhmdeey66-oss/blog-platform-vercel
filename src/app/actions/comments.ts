"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/user/requireProfile";

const createCommentSchema = z.object({
  postId: z.string().uuid(),
  commentText: z.string().min(1).max(1000),
});

export async function createComment(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await requireProfile(supabase, user.id);

  const parsed = createCommentSchema.parse({
    postId: formData.get("post_id"),
    commentText: formData.get("comment_text"),
  });

  const { error } = await supabase.from("comments").insert({
    post_id: parsed.postId,
    user_id: profile.id,
    comment_text: parsed.commentText,
  });

  if (error) throw error;

  revalidatePath(`/posts/${parsed.postId}`);
}

