import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { createComment } from "@/app/actions/comments";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/user/getProfile";

type NameRel = { name: string | null } | Array<{ name: string | null }> | null;

function getName(rel: NameRel) {
  if (!rel) return null;
  if (Array.isArray(rel)) return rel[0]?.name ?? null;
  return rel.name ?? null;
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profile = user ? await getProfile(supabase, user.id) : null;
  const role = profile?.role;

  const { data: post, error } = await supabase
    .from("posts")
    .select(
      "id,title,body,image_url,summary,created_at,author_id,author:users(name),comments(id,comment_text,created_at,user_id,user:users(name))",
    )
    .eq("id", id)
    .maybeSingle<{
      id: string;
      title: string;
      body: string;
      image_url: string | null;
      summary: string | null;
      created_at: string;
      author_id: string;
      author: NameRel;
      comments: Array<{
        id: string;
        comment_text: string;
        created_at: string;
        user_id: string;
        user: NameRel;
      }>;
    }>();

  if (error) throw error;
  if (!post) notFound();

  const canEdit =
    role === "admin" || (role === "author" && user?.id === post.author_id);

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              By {getName(post.author) ?? "Unknown"} ·{" "}
              {new Date(post.created_at).toLocaleString()}
            </p>
          </div>
          {canEdit ? (
            <Link
              href={`/editor/${post.id}`}
              className="shrink-0 rounded-xl border border-zinc-200 px-3 py-2 text-sm hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/5"
            >
              Edit
            </Link>
          ) : null}
        </div>

        {post.image_url ? (
          <div className="relative aspect-[16/7] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-white/5">
            <Image
              src={post.image_url}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 768px"
              priority
            />
          </div>
        ) : null}

        {post.summary ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200">
            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              AI Summary
            </div>
            <p className="mt-2 leading-6">{post.summary}</p>
          </div>
        ) : null}
      </div>

      <article className="space-y-4 leading-7 text-zinc-900 dark:text-zinc-50">
        {post.body.split("\n").map((line, idx) => (
          <p key={idx} className="whitespace-pre-wrap">
            {line}
          </p>
        ))}
      </article>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight">Comments</h2>
          {!user ? (
            <Link
              href="/login"
              className="text-sm text-zinc-600 hover:underline dark:text-zinc-300"
            >
              Sign in to comment
            </Link>
          ) : null}
        </div>

        {user ? (
          <form action={createComment} className="space-y-2">
            <input type="hidden" name="post_id" value={post.id} />
            <textarea
              name="comment_text"
              required
              rows={3}
              className="w-full rounded-2xl border border-zinc-200 bg-white p-3 text-sm dark:border-white/10 dark:bg-white/5"
              placeholder="Write a comment…"
            />
            <button className="rounded-xl bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-100">
              Post comment
            </button>
          </form>
        ) : null}

        <div className="grid gap-3">
          {post.comments?.length ? (
            post.comments
              .slice()
              .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
              .map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{getName(c.user) ?? "Unknown"}</span>
                    <span>{new Date(c.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-zinc-800 dark:text-zinc-100">
                    {c.comment_text}
                  </p>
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

