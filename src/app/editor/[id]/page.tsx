import { redirect } from "next/navigation";

import { updatePost } from "@/app/actions/posts";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/user/requireProfile";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  const profile = await requireProfile(supabase, user.id);
  if (!(profile.role === "author" || profile.role === "admin")) {
    redirect("/posts");
  }

  const { data: post, error } = await supabase
    .from("posts")
    .select("id,title,body,image_url,author_id")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      title: string;
      body: string;
      image_url: string | null;
      author_id: string;
    }>();

  if (error) throw error;
  if (!post) redirect("/posts");

  const canEdit =
    profile.role === "admin" ||
    (profile.role === "author" && post.author_id === profile.id);
  if (!canEdit) redirect(`/posts/${id}`);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">Edit post</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
        Editing does not re-run the AI summary by default (keeps original summary).
      </p>

      <form action={updatePost} className="mt-6 space-y-4">
        <input type="hidden" name="id" value={post.id} />

        <div>
          <label className="text-sm font-medium">Title</label>
          <input
            name="title"
            required
            defaultValue={post.title}
            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Featured image URL</label>
          <input
            name="image_url"
            defaultValue={post.image_url ?? ""}
            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Body</label>
          <textarea
            name="body"
            required
            rows={10}
            defaultValue={post.body}
            className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white p-3 text-sm dark:border-white/10 dark:bg-white/5"
          />
        </div>

        <button className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-100">
          Save changes
        </button>
      </form>
    </div>
  );
}

