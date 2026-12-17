# Data model

Supabase Postgres is the source of truth. The generated TypeScript database model is in `src/types/database.types.ts`; migrations in `supabase/migrations` define the schema and policies.

## Content tables

- `homepage_content`: single row containing the home introduction.
- `profile_content`: single row containing the About introduction and profile photo/CV storage paths.
- `experience_entries`, `education_entries`: ordered profile records.
- `skill_categories` and `skills`: ordered categories and their ordered skills. Deleting a category cascades to its skills.
- `projects`: project copy, featured flag, links, and detail text.
- `project_slugs`: project URL slugs; a project has at most one current slug. Slugs are unique and lowercase URL-safe strings.
- `technologies` and `project_technologies`: reusable technology names and ordered many-to-many project assignments.
- `project_media`: ordered project images/GIFs with required alt text and at most one main image per project. Deleting a project cascades to its media records.
- `contact_methods`: ordered public email/link/phone contact methods with a label, icon key, and value. Email is required; there is no enabled/disabled field.

## Messages and administration

- `visitor_messages`: submitted email and message, creation time, read state, notification status, and notification attempt time. Public clients cannot insert messages directly; the Edge Function uses the service role.
- `admin_config`: identifies the single designated administrator by auth user ID.
- `private.contact_submission_rate_limits`: private per-IP counters for the public contact form. The service-role-only `consume_contact_submission_limit` function permits five submissions per 15-minute window and old counters are pruned after 24 hours. The table is not exposed through the Data API.
- `project_media_cleanup`: administrator-managed retry records for project-media objects whose Storage deletion failed after their `project_media` row was removed or replaced. Records are scoped to a project and cascade when that project is deleted.

All content tables use UUID identifiers except the single-row home/profile records, which use a checked boolean key. Public reads are allowed for portfolio content. Writes are restricted by RLS to the designated administrator. Visitor messages are readable and manageable only by that administrator.

## Storage

- `project-media`: public JPEG, PNG, WebP, and GIF assets; images are limited to 5 MB and GIFs to 10 MB.
- `profile-photo`: public JPEG, PNG, and WebP images up to 5 MB.
- `profile-cv`: public PDF files up to 10 MB.

Administrators alone can upload, replace, and delete these files. Storage paths are stored with their related content records. Project media gets unique object paths so replacing a file cannot overwrite an object still referenced by its existing metadata. Media changes from the admin editor are staged until the project is saved. On removal, the metadata row is deleted first; if Storage cleanup fails, `project_media_cleanup` records the object path for an administrator to retry. Schema changes are versioned in `supabase/migrations`.
