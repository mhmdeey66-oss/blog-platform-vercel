import Image from "next/image";
import Link from "next/link";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const PAGE_SIZE = 5;

type NameRel = { name: string | null } | Array<{ name: string | null }> | null;

function safeInt(value: string | undefined, fallback: number) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function getName(rel: NameRel) {
  if (!rel) return null;
  if (Array.isArray(rel)) return rel[0]?.name ?? null;
  return rel.name ?? null;
}

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q, page } = await searchParams;
  const currentPage = safeInt(page, 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("posts")
    .select("id,title,summary,image_url,created_at,author:users(name)", {
      count: "exact",
    })
    .order("created_at", { ascending: false });

  if (q && q.trim()) {
    query = query.ilike("title", `%${q.trim()}%`);
  }

  const { data, error, count } = await query.range(from, to).returns<
    Array<{
      id: string;
      title: string;
      summary: string | null;
      image_url: string | null;
      created_at: string;
      author: NameRel;
    }>
  >();
  if (error) throw error;

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            Search titles, open a post to read and comment.
          </p>
        </div>

        <form className="flex gap-2" action="/posts" method="get">
          <input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search…"
            className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5 sm:w-64"
          />
          <button className="rounded-xl bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-100">
            Search
          </button>
        </form>
      </div>

      <div className="grid gap-4">
        {data?.length ? (
          data.map((post) => (
            <Link
              key={post.id}
              href={`/posts/${post.id}`}
              className="group rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-white/5"
            >
              <div className="flex gap-4">
                <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-white/5">
                  {post.image_url ? (
                    <Image
                      src={post.image_url}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="truncate text-lg font-semibold group-hover:underline">
                      {post.title}
                    </h2>
                    <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                      {new Date(post.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 max-h-16 overflow-hidden text-sm text-zinc-600 dark:text-zinc-300">
                    {post.summary || "Summary is being generated…"}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                    By {getName(post.author) ?? "Unknown"}
                  </p>
                </div>
              </div>
            </Link>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-600 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300">
            No posts found.
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-sm">
        <div className="text-zinc-500 dark:text-zinc-400">
          Page {currentPage} of {totalPages} ({total} posts)
        </div>
        <div className="flex gap-2">
          <Link
            aria-disabled={currentPage <= 1}
            className={`rounded-xl border px-3 py-1.5 ${
              currentPage <= 1
                ? "pointer-events-none border-zinc-200 text-zinc-400 dark:border-white/10 dark:text-zinc-500"
                : "border-zinc-200 hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/5"
            }`}
            href={{
              pathname: "/posts",
              query: { q: q ?? "", page: String(Math.max(1, currentPage - 1)) },
            }}
          >
            Prev
          </Link>
          <Link
            aria-disabled={currentPage >= totalPages}
            className={`rounded-xl border px-3 py-1.5 ${
              currentPage >= totalPages
                ? "pointer-events-none border-zinc-200 text-zinc-400 dark:border-white/10 dark:text-zinc-500"
                : "border-zinc-200 hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/5"
            }`}
            href={{
              pathname: "/posts",
              query: { q: q ?? "", page: String(Math.min(totalPages, currentPage + 1)) },
            }}
          >
            Next
          </Link>
        </div>
      </div>
    </div>
  );
}

