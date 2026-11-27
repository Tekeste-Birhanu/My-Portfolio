import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AdminIcon } from "../../shared/components/Icon.tsx";
import { deleteProfileEntry, reorderProfileEntries, saveProfileEntry } from "../../lib/profile-admin.ts";
import { ENTRY_FIELDS, PROFILE_CONTROL_CLASS, PROFILE_LABEL_CLASS } from "./profile-shared.ts";
import type { EntryDraft, EntryKind, ExperienceEntry, ProfileActionRunner } from "./profile-shared.ts";

function emptyEntry(kind: EntryKind): EntryDraft {
  return Object.fromEntries(ENTRY_FIELDS[kind].map(({ name }) => [name, ''])) as EntryDraft;
}

export function ProfileEntrySection({ kind, title, items, busy, run, confirm }: { kind: EntryKind; title: string; items: ExperienceEntry[]; busy: boolean; run: ProfileActionRunner; confirm: (message: string, confirmLabel?: string) => Promise<boolean> }) {
  const snapshot = JSON.stringify(items);
  const lastSnapshot = useRef(snapshot);
  const [drafts, setDrafts] = useState<Record<string, Partial<ExperienceEntry>>>(() => Object.fromEntries(items.map((item) => [item.id, { ...item }])));
  const [newEntry, setNewEntry] = useState(() => emptyEntry(kind));
  const [isAdding, setIsAdding] = useState(false);
  const [orderedIds, setOrderedIds] = useState<string[]>(() => items.map((item) => item.id));
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [orderNotice, setOrderNotice] = useState('');
  useEffect(() => {
    if (snapshot === lastSnapshot.current) return;
    lastSnapshot.current = snapshot;
    setDrafts(Object.fromEntries(items.map((item) => [item.id, { ...item }])));
    setOrderedIds(items.map((item) => item.id));
  }, [items, snapshot]);

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    void run(() => reorderProfileEntries(kind, next.map((item) => item.id)), `${title} order saved.`);
  };
  const orderedItems = kind === 'experience'
    ? [...orderedIds.flatMap((id) => { const item = items.find((entry) => entry.id === id); return item ? [item] : []; }), ...items.filter((item) => !orderedIds.includes(item.id))]
    : items;
  const reorderExperience = (targetId: string) => {
    if (!draggedId || draggedId === targetId || busy) return;
    const next = orderedItems.map((item) => item.id);
    const sourceIndex = next.indexOf(draggedId);
    const targetIndex = next.indexOf(targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const [moved] = next.splice(sourceIndex, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);
    setOrderedIds(next);
    void run(() => reorderProfileEntries(kind, next), 'Experience order saved.');
  };

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await run(() => saveProfileEntry(kind, newEntry), `${title} entry added.`);
    if (saved) {
      setNewEntry(emptyEntry(kind));
      setIsAdding(false);
    }
  };
  const addEntryForm = <form className="grid min-h-full min-w-0 content-start gap-3 rounded-[4px] border border-dashed border-border bg-surface-subtle p-[0.9rem]" aria-label={`Add ${title.toLocaleLowerCase()} entry`} onSubmit={add}>
    <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
      {ENTRY_FIELDS[kind].map((field) => <label className={`${PROFILE_LABEL_CLASS} ${field.multiline ? 'col-span-full max-[640px]:col-auto' : ''}`} key={field.name}>
        <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
        {field.multiline
          ? <textarea className={`${PROFILE_CONTROL_CLASS} resize-y focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} rows={3} value={newEntry[field.name]} required={field.required} autoFocus={field.name === ENTRY_FIELDS[kind][0].name} onChange={(event) => setNewEntry((current) => ({ ...current, [field.name]: event.target.value }))} />
          : <input className={`${PROFILE_CONTROL_CLASS} focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} value={newEntry[field.name]} required={field.required} autoFocus={field.name === ENTRY_FIELDS[kind][0].name} onChange={(event) => setNewEntry((current) => ({ ...current, [field.name]: event.target.value }))} />}
      </label>)}
    </div>
    <div className="flex flex-wrap justify-end gap-2">
      <button className="min-h-11 rounded-[4px] border border-border bg-transparent px-4 font-mono text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" disabled={busy} onClick={() => { setNewEntry(emptyEntry(kind)); setIsAdding(false); }}>Cancel</button>
      <button className="inline-flex min-h-11 items-center gap-2 rounded-[4px] border border-accent bg-transparent px-4 font-mono text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="submit" disabled={busy} aria-label={`Add ${title.toLocaleLowerCase()} entry`} title={`Add ${title.toLocaleLowerCase()} entry`}><AdminIcon name="plus" /> Add experience</button>
    </div>
  </form>;

  return <section className="grid content-start gap-[0.85rem] min-w-0 rounded-[4px] border border-border bg-surface p-4 [&>h2]:m-0 [&>h2]:text-[1.2rem] [&_h3]:m-0 [&_h3]:font-mono [&_h3]:text-base" aria-labelledby={`profile-${kind}-title`}>
    <h2 className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl" id={`profile-${kind}-title`}>{title}</h2>
    {kind === 'experience' && <p className="sr-only" role="status" aria-live="polite">{orderNotice}</p>}
    {items.length === 0 && <p className="mt-8 border-t border-border py-4 text-muted mb-4">No {title.toLocaleLowerCase()} entries yet.</p>}
    <ol className="m-0 grid list-none grid-cols-2 items-stretch gap-3 p-0 max-[800px]:grid-cols-1">
      {orderedItems.map((item, index) => {
        const draft = drafts[item.id] ?? item;
        return <li className={`grid min-w-0 content-start gap-3 rounded-[4px] border border-border p-[0.9rem] ${draggedId === item.id ? 'opacity-[0.55]' : ''}`} key={item.id}
          onDragOver={kind === 'experience' ? (event) => event.preventDefault() : undefined}
          onDrop={kind === 'experience' ? (event) => { event.preventDefault(); reorderExperience(item.id); setDraggedId(null); } : undefined}
        >
          <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
            {ENTRY_FIELDS[kind].map((field) => <label className={`${PROFILE_LABEL_CLASS} ${field.multiline ? 'col-span-full max-[640px]:col-auto' : ''}`} key={field.name}>
              <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
              {field.multiline
                ? <textarea className={`${PROFILE_CONTROL_CLASS} resize-y focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} rows={3} value={draft[field.name] ?? ''} required={field.required} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: { ...draft, [field.name]: event.target.value } }))} />
                : <input className={`${PROFILE_CONTROL_CLASS} focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} value={draft[field.name] ?? ''} required={field.required} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: { ...draft, [field.name]: event.target.value } }))} />}
            </label>)}
          </div>
          <div className="flex flex-wrap items-center gap-[0.45rem] [&>.button]:mt-0 [&>.button]:min-h-[44px] [&>.button]:px-[0.65rem] [&>.button]:py-[0.4rem] [&>.button]:text-[0.85rem]">
            {kind === 'experience' ? <button className="inline-flex w-[2.75rem] min-w-[2.75rem] min-h-[2.75rem] h-[2.75rem] items-center justify-center p-0 border border-border rounded-[4px] bg-surface text-muted cursor-grab text-[1.35rem] touch-none [&:hover:not(:disabled)]:border-accent [&:hover:not(:disabled)]:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] [&:hover:not(:disabled)]:text-text active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" draggable={!busy} aria-label={`Reorder ${draft.role || 'experience entry'}, position ${index + 1} of ${orderedItems.length}. Use the up or down arrow key to move.`} aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder, or use arrow keys" onDragStart={(event) => { setDraggedId(item.id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', item.id); }} onDragEnd={() => setDraggedId(null)} onKeyDown={(event) => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
              event.preventDefault();
              const targetIndex = index + (event.key === 'ArrowUp' ? -1 : 1);
              if (targetIndex < 0 || targetIndex >= orderedItems.length) return;
              const next = orderedItems.map((entry) => entry.id);
              [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
              setOrderedIds(next);
              setOrderNotice(`Experience order saved: ${draft.role || 'Experience entry'} is at position ${targetIndex + 1} of ${orderedItems.length}.`);
              void run(() => reorderProfileEntries(kind, next), 'Experience order saved.');
            }}>⠿</button> : <>
              <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy || index === 0} onClick={() => move(index, -1)}>Move earlier</button>
              <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy || index === items.length - 1} onClick={() => move(index, 1)}>Move later</button>
              <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" aria-label={`Save ${title.toLocaleLowerCase()} entry: ${draft.role || draft.organization || 'untitled'}`} disabled={busy} onClick={() => void run(() => saveProfileEntry(kind, { ...draft, id: item.id }), `${title} entry saved.`)}>Save</button>
            </>}
            <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-error bg-transparent hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy} onClick={() => {
              void confirm(`Remove this ${title.toLocaleLowerCase()} entry?`, 'Remove entry').then((confirmed) => { if (confirmed) void run(() => deleteProfileEntry(kind, item.id), `${title} entry removed.`); });
            }} aria-label={`Delete ${title.toLocaleLowerCase()} entry: ${draft.role || draft.organization || 'untitled'}`} title="Delete entry"><AdminIcon name="trash" /></button>
          </div>
        </li>;
      })}
    <li className="min-w-0">
      {isAdding ? addEntryForm : (
        <button
          className="grid h-full min-h-[12rem] w-full place-items-center rounded-[4px] border border-dashed border-accent bg-transparent text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_6%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
          type="button"
          disabled={busy}
          aria-label={`Add ${title.toLocaleLowerCase()} entry`}
          title={`Add ${title.toLocaleLowerCase()} entry`}
          onClick={() => setIsAdding(true)}
        >
          <AdminIcon name="plus" className="size-9" />
        </button>
      )}
    </li>
    </ol>
  </section>;
}
