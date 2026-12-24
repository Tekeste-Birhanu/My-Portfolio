# Application flows

## Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Home, profile, projects, and contact sections | Public |
| `/projects/:slug` | Project details and media | Public |
| `/admin` | Administrator sign-in | Public entry; auth required for dashboard |
| `/admin/projects` | Project list and ordering | Designated admin |
| `/admin/projects/new`, `/admin/projects/:projectId` | Create or edit a project | Designated admin |
| `/admin/about` | Edit profile, experience, skills, and photo | Designated admin |
| `/admin/contact` | Edit contact methods and manage messages | Designated admin |
| `/admin/contact/:messageId` | Read a visitor message | Designated admin |
| `/admin/reset-password` | Recover or update password | Auth flow |

`/projects`, `/about`, and `/contact` redirect to their home page sections. Old `/admin/profile` and `/admin/mailbox` paths redirect to their current admin routes.

Unknown public paths and unknown `/admin/...` paths show separate, styled 404 pages. Unexpected route rendering or lazy-module loading failures show a friendly recovery page; it reports when the browser is offline and offers retry and a route-appropriate home link. Temporary data-service errors remain within their page or section and provide retry where available.

## Visitor journeys

1. Visitors browse the home page and jump to About, Projects, or Contact.
2. Selecting a project opens its detail page. Visitors can browse its media and follow repository or demo links when present.
3. Visitors choose a contact method or submit their email and message. Invalid or failed submissions show an error; successful submissions are stored and acknowledged.

## Administrator journeys

1. The administrator signs in with password or Google. The app verifies the account and designated-admin status before showing protected routes. Recovery and email verification flows return to the admin area.
2. The administrator creates and edits projects, profile entries, skills, categories, contact methods, and profile media. Project image additions, replacements, removals, reordering, and cover selection are staged in the editor and applied when the project is saved. New and replaced project media get alt text from the project name and current image position. Saved changes update Supabase and refresh relevant data.
3. The administrator reads visitor messages, marks them read, or removes them. Destructive actions use an in-app confirmation dialog.
4. Signing out clears the local admin session and cached admin data. Inactivity also ends the session.

## Shared states

Data-backed pages show loading skeletons, empty states, and retryable errors. Success and failure feedback uses in-app toasts. Protected routes wait for auth verification and send signed-out users to sign-in.

On a first visit to `/` or `/#home`, a branded loading screen displays the owner name and quote while the public app bundle and eager home profile content load. It remains until that content is loaded or its error state is shown. Projects and contact content keep their own deferred loading states. As the intro exits, the hero fades in behind it while the quote and accent line fade and the owner name moves once into the hero heading. The loading screen does not wait for profile image loading; the image appears when its own request completes. Reduced-motion preferences shorten the wait and remove the name movement.
