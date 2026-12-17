# Product

## Summary

A personal developer portfolio for presenting projects, experience, skills, and contact options. A private admin area lets the site owner maintain that content and manage visitor messages.

## Users and goals

- **Visitors:** browse projects and profile information, follow project links, and contact the owner.
- **Administrator:** sign in, update portfolio content, and read or remove submitted messages.

## Current features

- Home page with introduction, featured projects, and contact links.
- Project list and detail pages with descriptions, technologies, and media.
- Admin project editing supports adding, replacing, removing, reordering, and selecting project media; image changes are applied with the project save flow.
- Profile with experience, skills, and profile photo.
- Contact methods and a validated contact form.
- Admin editors for projects, profile, contact methods, and visitor messages.

## Core requirements

- Public pages show content stored in Supabase and provide loading, empty, and error states.
- Only the designated, verified administrator can access admin data and write portfolio content.
- Contact submissions are validated by the Edge Function, stored as visitor messages, and emailed when Brevo is configured.
- Admin content changes persist in Supabase; destructive actions use the app's confirmation dialog.
- New and replaced project media receive alternative text based on the project name and their position (for example, “Cloud-Box image 1”); existing saved media keeps its current text unless replaced.
- Pages work on mobile and desktop and support keyboard navigation and reduced motion.

## Constraints

The frontend is React, TypeScript, Tailwind CSS, and Vite. Supabase provides database, auth, storage, and Edge Functions. Contact notifications use Brevo. The project is configured for Cloudflare Pages deployment.
