# Architecture

## Overview

Single-page React application built with TypeScript and Vite. Public pages read portfolio content from Supabase. The protected admin edits that content. Supabase policies enforce data access; the browser UI is not the security boundary.

## Stack

- React, TypeScript, React Router, Tailwind CSS, and Vite.
- Supabase Postgres, Auth, Storage, and Edge Functions.
- Brevo SMTP API for contact notifications.
- Vitest for unit tests; TypeScript compiler for typechecking.

## Source organization

- `src/main.tsx` configures providers and top-level routing, and lazy-loads the public and admin applications directly from `src/public-pages` and `src/admin-pages`.
- `src/public-pages` groups public route composition and page sections by visitor-facing area: `home`, `projects`, `about`, and `contact`.
- `src/admin-pages` groups protected pages by feature, with authentication and shared admin layout under their own folders.
- `src/shared/components` contains UI used across public and admin pages. `src/lib` contains Supabase data access and domain operations; `src/types` contains shared and generated database types.
- The top-level data router supplies a shared route error page for render and lazy-import failures. Public and admin apps handle unknown URLs with separate 404 pages; page and section data failures keep their local retry states.

## Data flow

- Public content helpers query Supabase, map rows to page models, and use a small browser cache for public project data.
- Admin pages use Supabase Auth, an admin auth context, React Query, and data-access helpers under `src/lib`.
- Contact form requests go to the `submit-contact` Edge Function. It bounds and validates the request, limits each forwarded client IP to five submissions per 15-minute window, stores accepted messages with the service role, then attempts email notification and records its status. The rate-limit counter lives in the private `private` schema and is pruned after 24 hours. Missing client IP data or a failed rate-limit check causes the function to fail closed; this IP limit reduces simple spam but does not stop distributed abuse.
- Project and profile images are stored in public Supabase Storage buckets. Admin uploads and mutations are restricted by RLS and storage policies.
- Project media uploads use unique storage paths and save metadata in `project_media`. The admin editor stages image changes until Save project; duplicate detection compares file content against saved media and pending drafts. Removing media deletes its database row before attempting Storage cleanup, so removed content no longer appears publicly even if file cleanup must be retried. Failed Storage cleanup is recorded in `project_media_cleanup` for the admin to retry.

## Security and configuration

The admin session must belong to a verified account listed as the designated administrator. `is_designated_admin()` and row-level security enforce authorization in Postgres. Public browser configuration uses only the Supabase URL and anon key. Service-role and Brevo keys stay in Edge Function secrets.

Local frontend settings are read from `.env` or `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optional `VITE_SITE_URL`). Database changes are versioned in `supabase/migrations`; review migrations before applying them.

The contact rate limit uses the first address in Supabase's forwarded `X-Forwarded-For` header. Apply the rate-limit migration before deploying the updated `submit-contact` function, which calls its database function. The migration and function must both be deployed for the limit to work in production.

## Deployment

Vite produces the static site for Cloudflare Pages. Supabase schema, storage policies, auth settings, and Edge Function secrets are configured separately. Contact email delivery depends on valid Brevo secrets and sender configuration.

```text
+-----------------------+   deploys built static site   +-----------------------+
|    Vite build output  | ----------------------------> |   Cloudflare Pages    |
+-----------------------+                                |       (hosting)       |
                                                         +-----------+-----------+
                                                                     | serves app
                                                                     v
                                                         +-----------------------+
                                                         |        Web App        |
                                                         |    (visitor/admin)    |
                                                         +-----------+-----------+
                                                                     |
                                               content, auth, storage,|
                                               contact submissions   |
                                                                     v
                                                         +-----------------------+
                                                         |       Supabase        |
                                                         | DB, Auth, Storage,    |
                                                         | submit-contact        |
                                                         +-----------+-----------+
                                                                     |
                                                        contact email|
                                                                     v
                                                         +-----------------------+
                                                         |         Brevo         |
                                                         |  email notification   |
                                                         +-----------------------+
```
