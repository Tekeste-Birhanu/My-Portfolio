# Architecture

## Overview

Single-page React application built with TypeScript and Vite. Public pages read portfolio content from Supabase. The protected admin edits that content. Supabase policies enforce data access; the browser UI is not the security boundary.

## Stack

- React, TypeScript, React Router, Tailwind CSS, and Vite.
- Supabase Postgres, Auth, Storage, and Edge Functions.
- Brevo SMTP API for contact notifications.
- Vitest for unit tests; TypeScript compiler for typechecking.

## Data flow

- Public content helpers query Supabase, map rows to page models, and use a small browser cache for public project data.
- Admin pages use Supabase Auth, an admin auth context, React Query, and data-access helpers under `src/lib`.
- Contact form requests go to the `submit-contact` Edge Function. It bounds and validates the request, stores the message with the service role, then attempts email notification and records its status.
- Project and profile images are stored in public Supabase Storage buckets. Admin uploads and mutations are restricted by RLS and storage policies.

## Security and configuration

The admin session must belong to a verified account listed as the designated administrator. `is_designated_admin()` and row-level security enforce authorization in Postgres. Public browser configuration uses only the Supabase URL and anon key. Service-role and Brevo keys stay in Edge Function secrets.

Local frontend settings are read from `.env` or `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optional `VITE_SITE_URL`). Database changes are versioned in `supabase/migrations`; review migrations before applying them.

## Deployment

Vite produces the static site for Cloudflare Pages. Supabase schema, storage policies, auth settings, and Edge Function secrets are configured separately. Contact email delivery depends on valid Brevo secrets and sender configuration.
