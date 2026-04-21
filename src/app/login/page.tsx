import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
        Create an account (Viewer or Author) or sign in to comment and write posts.
      </p>
      <div className="mt-6">
        <LoginForm />
      </div>
    </div>
  );
}

