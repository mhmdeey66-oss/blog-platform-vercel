import Link from "next/link";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/user/requireProfile";

type NameRel = { name: string | null } | Array<{ name: string | null }> | null;

function getName(rel: NameRel) {
  if (!rel) return null;
  if (Array.isArray(rel)) return rel[0]?.name ?? null;
  return rel.name ?? null;
}

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  const profile = await requireProfile(supabase, user.id);
  if (profile.role !== "admin") redirect("/posts");

  const { data: posts, error: postsError } = await supabase
    .from("posts")
    .select("id,title,created_at,author:users(name)")
    .order("created_at", { ascending: false })
    .limit(10)
    .returns<
      Array<{
        id: string;
        title: string;
        created_at: string;
        author: NameRel;
      }>
    >();
  if (postsError) throw postsError;

  const { data: comments, error: commentsError } = await supabase
    .from("comments")
    .select("id,comment_text,created_at,post_id,user:users(name)")
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<
      Array<{
        id: string;
        comment_text: string;
        created_at: string;
        post_id: string;
        user: NameRel;
      }>
    >();
  if (commentsError) throw commentsError;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          Monitor posts and recent comments.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Latest posts</h2>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
          <ul className="space-y-2 text-sm">
            {posts?.length ? (
              posts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <Link href={`/posts/${p.id}`} className="truncate hover:underline">
                    {p.title}
                  </Link>
                  <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                    {getName(p.author) ?? "Unknown"} ·{" "}
                    {new Date(p.created_at).toLocaleDateString()}
                  </span>
                </li>
              ))
            ) : (
              <li className="text-zinc-600 dark:text-zinc-300">No posts yet.</li>
            )}
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recent comments</h2>
        <div className="grid gap-3">
          {comments?.length ? (
            comments.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>{getName(c.user) ?? "Unknown"}</span>
                  <span>{new Date(c.created_at).toLocaleString()}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap">{c.comment_text}</p>
                <Link
                  href={`/posts/${c.post_id}`}
                  className="mt-2 inline-block text-xs text-zinc-600 hover:underline dark:text-zinc-300"
                >
                  View post
                </Link>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-600 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300">
              No comments yet.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

