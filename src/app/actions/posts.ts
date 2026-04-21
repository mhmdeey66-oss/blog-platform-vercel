"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/user/requireProfile";
import { generateSummary } from "@/lib/ai/generateSummary";

const createPostSchema = z.object({
  title: z.string().min(3).max(200),
  imageUrl: z.string().url().optional().or(z.literal("")),
  body: z.string().min(20),
});

export async function createPost(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await requireProfile(supabase, user.id);
  if (!(profile.role === "author" || profile.role === "admin")) {
    throw new Error("Only Authors/Admins can create posts.");
  }

  const parsed = createPostSchema.parse({
    title: formData.get("title"),
    imageUrl: formData.get("image_url"),
    body: formData.get("body"),
  });

  const summary = await generateSummary({
    title: parsed.title,
    body: parsed.body,
    targetWords: 200,
  });

  const { data, error } = await supabase
    .from("posts")
    .insert({
      title: parsed.title,
      body: parsed.body,
      image_url: parsed.imageUrl || null,
      author_id: profile.id,
      summary,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) throw error;

  revalidatePath("/posts");
  redirect(`/posts/${data.id}`);
}

const updatePostSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(3).max(200),
  imageUrl: z.string().url().optional().or(z.literal("")),
  body: z.string().min(20),
});

export async function updatePost(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await requireProfile(supabase, user.id);
  if (!(profile.role === "author" || profile.role === "admin")) {
    throw new Error("Only Authors/Admins can edit posts.");
  }

  const parsed = updatePostSchema.parse({
    id: formData.get("id"),
    title: formData.get("title"),
    imageUrl: formData.get("image_url"),
    body: formData.get("body"),
  });

  const { error } = await supabase
    .from("posts")
    .update({
      title: parsed.title,
      body: parsed.body,
      image_url: parsed.imageUrl || null,
    })
    .eq("id", parsed.id);

  if (error) throw error;

  revalidatePath(`/posts/${parsed.id}`);
  revalidatePath("/posts");
  redirect(`/posts/${parsed.id}`);
}

