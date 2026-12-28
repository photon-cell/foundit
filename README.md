# FoundIt

FoundIt is a responsive lost-and-found frontend built with React, Vite, React Router, Lucide React, and plain CSS.

## Getting started

```sh
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` before starting the app. Never put a Supabase `service_role` key in a Vite environment variable.

## Supabase setup

1. Create a Supabase project and copy its Project URL and anon/publishable key into `.env`.
2. Open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql). It creates the `items` table, owner-only saved reports and saved searches, row-level security policies, and the public `item-images` bucket with its upload/delete policies. Re-run this idempotent script on existing projects to install the saved-feature tables.
3. In Authentication settings, choose whether email confirmation is required and configure the allowed redirect URLs for your deployment.

## Pages

- `/` — Home, category shortcuts, recent reports, and how it works
- `/browse` — Search/filter public reports and save searches for in-app alerts
- `/item/:itemId` — Item details, related reports, and save controls
- `/auth` — Sign in or create an account
- `/report` — Create or edit your public reports (authentication required)
- `/dashboard` — Manage reports, saved reports/searches, recently viewed items, and match suggestions (authentication required)

## Checks

```sh
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Reports are stored in Supabase Postgres and photos are uploaded to the public `item-images` bucket. The previous Phase 3 `localStorage` demo data is not automatically migrated. Item descriptions and reporter display names are public, so do not include private identifying details. Row Level Security restricts report creation, updates, and deletion to the signed-in owner; the frontend uses only the anon/publishable key.

Saved reports and saved-search definitions are account-synced and private to their owner. Recently viewed report IDs remain in browser local storage on the current device. Saved-search matches appear in the existing in-app notification menu; email and push alerts are not sent.
