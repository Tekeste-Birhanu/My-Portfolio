# Design

## Direction

Dark, restrained portfolio styling. Content and project work stay prominent; the admin uses the same visual language with denser editing controls.

## Foundations

- **Color:** near-black background (`#11151b`), dark surfaces (`#1a2028`, `#222a34`), light text (`#e8edf3`), muted text (`#abb5c2`), green accent (`#4caa88`), and red error color (`#ff7777`). Use theme tokens in `src/styles.css`.
- **Type:** system sans-serif for general text and system monospace for headings and selected labels.
- **Shape:** fine borders and small corner radii; use panels sparingly.
- **Layout:** centered content with responsive spacing. Public navigation adapts to a mobile menu; admin navigation reuses the public mobile navigation pattern.
- **Home hero:** uses the plain dark page background without a grid or radial glow. The role text uses a green-to-sky-blue gradient and types on entry or when scrolling back into the hero; the owner name is slightly smaller.
- **Icons and media:** use shared icon components for interface and contact marks; provide useful alternative text for content images. New and replaced project media currently use the project name plus image position (for example, “Cloud-Box image 1”); existing media keeps its saved alt text until replaced.

## Patterns

- Buttons and fields have visible keyboard focus and adequate touch targets.
- Loading skeletons match the content layout. Empty and error states explain the next available action.
- Toasts report completed or failed operations. Destructive actions use the shared confirmation dialog and subtle red styling.
- Contact methods display as cards in the admin editor. Their fields are vertically stacked with a centered remove action; the add action is a plus card.
- Reorderable cards support pointer/touch dragging and keyboard controls where implemented.
- Motion respects `prefers-reduced-motion`.
- Error pages use the same dark theme, restrained red error accent, and clear recovery actions as the rest of the site. A short fade and upward entrance is disabled when reduced motion is preferred.

## Accessibility

Use semantic headings and controls, associated form labels, accessible names for icon-only buttons, keyboard operation, visible focus, and sufficient contrast. Do not communicate state by color alone.
