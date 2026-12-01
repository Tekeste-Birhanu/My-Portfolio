import { useEffect, useRef, useState } from "react";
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
  const previousItems = useRef(items);
  const [drafts, setDrafts] = useState<Record<string, Partial<ExperienceEntry>>>(() => Object.fromEntries(items.map((item) => [item.id, { ...item }])));
  const [newEntries, setNewEntries] = useState<{ key: string; entry: EntryDraft }[]>([]);
  const [orderedIds, setOrderedIds] = useState<string[]>(() => items.map((item) => item.id));
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [orderNotice, setOrderNotice] = useState('');
  useEffect(() => {
    if (snapshot === lastSnapshot.current) return;
    lastSnapshot.current = snapshot;
    const priorItems = previousItems.current;
    previousItems.current = items;
    setDrafts((currentDrafts) => Object.fromEntries(items.map((item) => {
      const previous = priorItems.find((previousItem) => previousItem.id === item.id);
      const draft = currentDrafts[item.id];
      if (!previous || !draft) return [item.id, { ...item }];
      const merged: Partial<ExperienceEntry> = { ...item };
      for (const field of ENTRY_FIELDS[kind]) {
        if (draft[field.name] !== previous[field.name]) {
          Object.assign(merged, { [field.name]: draft[field.name] });
        }
      }
      return [item.id, merged];
    })));
    setOrderedIds((currentIds) => {
      const previousIds = priorItems.map((item) => item.id);
      const hasPendingOrder = currentIds.some((id, index) => id !== previousIds[index]);
      const refreshedIds = items.map((item) => item.id);
      if (!hasPendingOrder) return refreshedIds;
      return [
        ...currentIds.filter((id) => refreshedIds.includes(id)),
        ...refreshedIds.filter((id) => !currentIds.includes(id)),
      ];
    });
  }, [items, kind, snapshot]);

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
    setOrderNotice('Order changed. Save the section to publish the new order.');
  };

  const hasChanges = newEntries.length > 0
    || items.some((item) => JSON.stringify(drafts[item.id] ?? item) !== JSON.stringify(item))
    || orderedIds.some((id, index) => id !== items[index]?.id);
  const saveSection = () => {
    const savedNewKeys: string[] = [];
    void run(async () => {
      for (const draftEntry of newEntries) {
        await saveProfileEntry(kind, draftEntry.entry);
        savedNewKeys.push(draftEntry.key);
      }
      for (const item of items) {
        const draft = drafts[item.id] ?? item;
        if (JSON.stringify(draft) !== JSON.stringify(item)) {
          await saveProfileEntry(kind, { ...draft, id: item.id });
        }
      }
      if (orderedIds.some((id, index) => id !== items[index]?.id)) {
        await reorderProfileEntries(kind, orderedIds);
      }
    }, `${title} saved.`).then((saved) => {
      if (saved) setNewEntries([]);
      else if (savedNewKeys.length > 0) setNewEntries((current) => current.filter(({ key }) => !savedNewKeys.includes(key)));
    });
  };

  return <section className="grid content-start gap-[0.85rem] min-w-0 rounded-[4px] border border-border bg-surface p-4 [&>h2]:m-0 [&>h2]:text-[1.2rem] [&_h3]:m-0 [&_h3]:font-mono [&_h3]:text-base" aria-labelledby={`profile-${kind}-title`}>
    <h2 className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl" id={`profile-${kind}-title`}>{title}</h2>
    {kind === 'experience' && <>
      <p className="m-0 max-w-[70ch] text-muted">Add education, internships, roles, or other milestones. Use Role for the milestone, Organization for the school or workplace, and Date range for its years. These entries appear on the public About page.</p>
      <p className="sr-only" role="status" aria-live="polite">{orderNotice}</p>
    </>}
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
              setOrderNotice(`Order changed. Save the section to publish the new order.`);
            }}>⠿</button> : <>
              <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy || index === 0} onClick={() => { const next = [...orderedItems]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; setOrderedIds(next.map((entry) => entry.id)); setOrderNotice('Order changed. Save the section to publish the new order.'); }}>Move earlier</button>
              <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy || index === items.length - 1} onClick={() => { const next = [...orderedItems]; [next[index], next[index + 1]] = [next[index + 1], next[index]]; setOrderedIds(next.map((entry) => entry.id)); setOrderNotice('Order changed. Save the section to publish the new order.'); }}>Move later</button>
            </>}
            <button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-error bg-transparent hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy} onClick={() => {
              void confirm(`Remove this ${title.toLocaleLowerCase()} entry?`, 'Remove entry').then((confirmed) => { if (confirmed) void run(() => deleteProfileEntry(kind, item.id), `${title} entry removed.`); });
            }} aria-label={`Delete ${title.toLocaleLowerCase()} entry: ${draft.role || draft.organization || 'untitled'}`} title="Delete entry"><AdminIcon name="trash" /></button>
          </div>
        </li>;
      })}
    {newEntries.map(({ key, entry }, index) => <li className="grid min-w-0 content-start gap-3 rounded-[4px] border border-dashed border-border bg-surface-subtle p-[0.9rem]" key={key}>
      <div className="font-mono text-sm text-accent">New journey entry {index + 1}</div>
      <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
        {ENTRY_FIELDS[kind].map((field) => <label className={`${PROFILE_LABEL_CLASS} ${field.multiline ? 'col-span-full max-[640px]:col-auto' : ''}`} key={field.name}>
          <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
          {field.multiline
            ? <textarea className={`${PROFILE_CONTROL_CLASS} resize-y focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} rows={3} value={entry[field.name]} onChange={(event) => setNewEntries((current) => current.map((draftEntry) => draftEntry.key === key ? { ...draftEntry, entry: { ...entry, [field.name]: event.target.value } } : draftEntry))} />
            : <input className={`${PROFILE_CONTROL_CLASS} focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} value={entry[field.name]} required={field.required} onChange={(event) => setNewEntries((current) => current.map((draftEntry) => draftEntry.key === key ? { ...draftEntry, entry: { ...entry, [field.name]: event.target.value } } : draftEntry))} />}
        </label>)}
      </div>
      <button className="justify-self-start border-0 bg-transparent p-0 font-mono text-error underline cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" disabled={busy} onClick={() => setNewEntries((current) => current.filter((draftEntry) => draftEntry.key !== key))}>Remove draft</button>
    </li>)}
    <li className="min-w-0">
      <button className="grid h-full min-h-[12rem] w-full place-items-center gap-2 rounded-[4px] border border-dashed border-accent bg-transparent p-4 text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_6%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy} aria-label={`Add ${title.toLocaleLowerCase()} entry`} title={`Add ${title.toLocaleLowerCase()} entry`} onClick={() => setNewEntries((current) => [...current, { key: crypto.randomUUID(), entry: emptyEntry(kind) }])}>
        <AdminIcon name="plus" className="size-9" />
        <span>Add journey entry</span>
      </button>
    </li>
    </ol>
    <div className="flex justify-end border-t border-border pt-4">
      <button className="min-h-[44px] rounded-[4px] border border-accent bg-accent px-5 font-mono text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed disabled:opacity-60" type="button" disabled={busy || !hasChanges} onClick={saveSection}>Save</button>
    </div>
  </section>;
}
