# Blogging Platform (Next.js + Supabase + Google Gemini)

Basic full‑stack blogging platform with role-based permissions and automatic AI summaries.

## Tech stack

- **Frontend/Backend**: Next.js (App Router) + React
- **Auth**: Supabase Auth
- **Database**: Supabase Postgres + Row Level Security (RLS)
- **AI summaries**: Google Gemini API (`@google/generative-ai`)
- **Styling**: Tailwind CSS

## Features

- **Roles**
  - **Author**: create posts, edit their own posts, view comments on their posts
  - **Viewer**: view posts, read summaries, comment on posts
  - **Admin**: view all posts, edit any post, monitor comments
- **Posts**
  - Title, featured image URL, body, comments section
  - Search by title
  - Pagination
  - Edit functionality (Author/Admin)
- **AI**
  - When a new post is created: generate ~200-word summary via Gemini → store in DB → show on listing

## Database setup (Supabase)

1. Create a Supabase project.
2. In the Supabase dashboard, open **SQL Editor** and run:
   - `supabase/schema.sql`
3. In **Authentication → Providers**, enable **Email** auth (default).

### Roles

- Sign-up flow allows choosing **Viewer** or **Author**.
- **Admin** is intentionally **not** selectable in the UI. Promote a user to admin in Supabase:
  - Table editor: `public.users` → set `role = 'admin'` for that user’s row.

## Environment variables

Create `.env.local` from `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon key
- `GOOGLE_AI_API_KEY`: Google Gemini API key

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Deployment (Vercel)

1. Push the repo to GitHub.
2. Create a new Vercel project from that repo.
3. Set environment variables in **Vercel → Project → Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GOOGLE_AI_API_KEY`
4. Deploy.

## Deployment (Netlify)

1. Push the repo to GitHub.
2. Create a new Netlify site from that repo.
3. Build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `.next`
4. Add the same environment variables in **Site configuration → Environment variables**.
5. Deploy.

## Notes on technical decisions

- **RLS-first design**: permissions are enforced in Postgres policies, not just the UI.
- **Server actions**: create/edit/comment flows run on the server so the Gemini API key never reaches the browser.
- **Summary generation on create**: the post insert happens only after the summary is generated to guarantee the listing page always shows stored summaries.

