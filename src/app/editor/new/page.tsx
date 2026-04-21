import { redirect } from "next/navigation";

import { createPost } from "@/app/actions/posts";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/user/requireProfile";

export default async function NewPostPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  const profile = await requireProfile(supabase, user.id);
  if (!(profile.role === "author" || profile.role === "admin")) {
    redirect("/posts");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">New post</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
        Saving will automatically generate an AI summary and store it in the database.
      </p>

      <form action={createPost} className="mt-6 space-y-4">
        <div>
          <label className="text-sm font-medium">Title</label>
          <input
            name="title"
            required
            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5"
            placeholder="My first post"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Featured image URL</label>
          <input
            name="image_url"
            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5"
            placeholder="https://…"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Body</label>
          <textarea
            name="body"
            required
            rows={10}
            className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white p-3 text-sm dark:border-white/10 dark:bg-white/5"
            placeholder="Write your post…"
          />
        </div>

        <button className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-100">
          Publish
        </button>
      </form>
    </div>
  );
}

