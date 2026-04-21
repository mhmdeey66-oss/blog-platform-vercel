import Link from "next/link";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions/auth";
import { getProfile } from "@/lib/user/getProfile";

export async function SiteHeader() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profile = user ? await getProfile(supabase, user.id) : null;
  const role = profile?.role;

  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-black/60">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href="/posts" className="font-semibold tracking-tight">
            Blogging Platform
          </Link>
          <nav className="hidden items-center gap-3 text-sm text-zinc-600 sm:flex dark:text-zinc-300">
            <Link href="/posts" className="hover:text-zinc-900 dark:hover:text-white">
              Posts
            </Link>
            {user && (role === "author" || role === "admin") ? (
              <Link
                href="/editor/new"
                className="hover:text-zinc-900 dark:hover:text-white"
              >
                New post
              </Link>
            ) : null}
            {user && role === "admin" ? (
              <Link href="/admin" className="hover:text-zinc-900 dark:hover:text-white">
                Admin
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-2 text-sm">
          {user ? (
            <>
              <Link
                href="/account"
                className="hidden text-zinc-600 hover:text-zinc-900 sm:inline dark:text-zinc-300 dark:hover:text-white"
              >
                {profile?.name ?? user.email}
                {role ? ` (${role})` : ""}
              </Link>
              <form action={signOut}>
                <button className="rounded-full border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-white/15 dark:hover:bg-white/5">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full border border-zinc-200 px-3 py-1.5 hover:bg-zinc-50 dark:border-white/15 dark:hover:bg-white/5"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

