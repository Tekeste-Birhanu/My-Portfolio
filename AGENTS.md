# AI Agent Instructions

> Instructions for the current TypeScript and Tailwind application.

## 1. Mission

Build the Developer Portfolio according to the approved requirements and existing codebase. Prefer correct, maintainable, secure, and testable solutions over the fastest-looking implementation.

## 2. Read the relevant context

Before making changes, inspect the repository and read relevant documents:

- docs/PRD.md — product goals, scope, and acceptance criteria
- docs/APP_FLOW.md — journeys, screens, and interaction states
- docs/DESIGN.md — visual and interaction conventions
- docs/ARCHITECTURE.md — system boundaries and technical decisions
- docs/SCHEMA.md — data structures and invariants
- README.md — setup and commands

Follow repository-specific instructions. Do not assume a capability applies if the project does not use it.

## 3. Working rules

- Inspect existing code before proposing or implementing changes.
- Work on one well-defined task at a time; avoid unrelated refactors.
- Follow approved behavior in the docs and architecture.
- Do not invent product behavior. Record consequential ambiguity as OPEN, propose a default, and ask for a decision.
- Treat user input and external data as untrusted.
- Never expose secrets, credentials, private data, or sensitive values in code, logs, tests, or documentation.
- Do not overwrite user changes or perform destructive operations without permission.
- Do not create branches, commits, or stashes unless the user explicitly requests them.
- During multi-phase work, complete only the approved phase, then stop and wait for explicit approval before the next phase. In Phase 4, stop for approval after each change.

## 4. Target implementation conventions

- **Stack:** React + TypeScript + Tailwind CSS + Supabase; Vite and Cloudflare Pages remain. No paid dependencies or service substitutions without approval.
- **TypeScript:** Keep application source and tests in TypeScript/TSX; use generated Supabase types at database boundaries.
- **Styling:** Use Tailwind utilities and named theme tokens. Do not create parallel token systems.
- Use small, single-purpose components and shared accessible UI where patterns repeat.
- Do not use native browser alert, confirm, prompt, or select popups. Use the shared accessible custom controls/dialogs for implemented flows; extend them for future flows.
- Enforce authorization in Supabase policies or trusted functions, not only in the UI.
- Keep secrets out of the browser; validate public input at trusted boundaries.
- Handle loading, empty, success, validation, and error states. Loading skeletons replace only data regions; toasts provide timed success/error feedback.

## 5. Verification

- Use the computer-use/browser tool already available in the environment for UI verification. Do not install or use Playwright, Puppeteer, Playwright MCP, or another browser-automation package.
- If browser access is unavailable, report the exact error, stop trying, mark all browser-dependent checks UNKNOWN, and list them for manual verification.
- Before marking work complete, check relevant requirements and verify the implementation.
- Run applicable existing tests, linting, type checks, and build commands. Do not claim a check passed unless it was run.
- Review the diff for regressions, accidental files, secrets, and unrelated changes.
- If a check cannot be run, state why. Never substitute an assumption for a passing result.

## 6. Documentation

- Keep docs aligned with the implemented app and clearly identify any planned behavior.
- Use stable requirement, journey, architecture-decision, and task IDs.
- If docs conflict, identify the conflict and follow explicit approved decisions. Keep consequential unresolved items OPEN.

## 7. Project-specific instructions

- **Application stack:** React, TypeScript, Tailwind CSS, Vite, Supabase Database/Auth/Storage/Edge Functions, Cloudflare Pages, and Brevo transactional email.
- **Runtime/package manager:** npm with Node.js 24.20.0 (Node 24.x); keep package-lock.json committed. In PowerShell use npm.cmd.
- **Current commands:** npm.cmd ci, npm.cmd run dev, npm.cmd run build, npm.cmd test.
- **Commands:** npm.cmd run build, npm.cmd run typecheck, and npm.cmd test.
- **Database:** Review migrations before applying. Never push, repair, reset, or otherwise mutate hosted Supabase unless explicitly authorized for that specific migration.
- **Security:** Only the designated administrator may access admin data; secrets stay server-side; validate public input at trusted boundaries.
- **Theme:** One dark theme. Do not add a light theme or theme toggle.
