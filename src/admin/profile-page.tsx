import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AdminProfileSkeleton } from '../skeletons.tsx';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminQueryKeys } from './query-client.ts';
import { useConfirm, useToast } from '../toast.tsx';
import { AdminIcon } from './admin-icon.tsx';
import {
  addSkillCategory,
  deleteProfileEntry,
  deleteSkill,
  deleteSkillCategory,
  getProfileEditorData,
  getProfilePhotoUrl,
  reorderProfileEntries,
  reorderSkillCategories,
  reorderSkills,
  renameSkillCategory,
  saveProfileEntry,
  saveProfileIntro,
  saveSkill,
  removeProfilePhoto,
  uploadProfilePhoto,
} from '../lib/profile-admin.ts';

type ProfileData = Awaited<ReturnType<typeof getProfileEditorData>>;
type ExperienceEntry = ProfileData['experience'][number];
type SkillCategory = ProfileData['categories'][number];
type SkillEntry = SkillCategory['skills'][number];
type EntryKind = 'experience';
type EntryFieldName = 'organization' | 'role' | 'date_range' | 'description';
type EntryDraft = Record<EntryFieldName, string>;
type ProfileAction = () => unknown | Promise<unknown>;
type ProfileActionRunner = (action: ProfileAction, successMessage: string | ((result: unknown) => string)) => Promise<boolean>;

const ENTRY_FIELDS: Record<EntryKind, { name: EntryFieldName; label: string; required?: boolean; multiline?: boolean }[]> = {
  experience: [
    { name: 'organization', label: 'Organization', required: true },
    { name: 'role', label: 'Role', required: true },
    { name: 'date_range', label: 'Date range' },
    { name: 'description', label: 'Description', multiline: true },
  ],
};
const PROFILE_CONTROL_CLASS = "w-full min-w-0 min-h-[44px] rounded-[4px] border border-border bg-bg px-[0.7rem] py-[0.6rem] text-text [font:inherit]";
const PROFILE_SKILL_CONTROL_CLASS = "w-full min-w-0 min-h-[44px] rounded-[4px] border border-border bg-bg px-[0.7rem] py-[0.6rem] text-text [font:inherit]";
const PROFILE_LABEL_CLASS = "grid gap-[0.35rem] font-mono text-[0.9rem]";

function emptyEntry(kind: EntryKind): EntryDraft {
  return Object.fromEntries(ENTRY_FIELDS[kind].map(({ name }) => [name, ''])) as EntryDraft;
}

function ProfileEntrySection({ kind, title, items, busy, run, confirm }: { kind: EntryKind; title: string; items: ExperienceEntry[]; busy: boolean; run: ProfileActionRunner; confirm: (message: string, confirmLabel?: string) => Promise<boolean> }) {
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

export function AdminProfilePage() {
  const toast = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const profileQuery = useQuery({ queryKey: adminQueryKeys.profile, queryFn: getProfileEditorData });
  const data = profileQuery.data ?? null;
  const [intro, setIntro] = useState(() => data?.profile.intro ?? '');
  const [busy, setBusy] = useState(false);
  const [photoAction, setPhotoAction] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [categoryDrafts, setCategoryDrafts] = useState<Record<string, string>>(() => Object.fromEntries((data?.categories ?? []).map((category) => [category.id, category.name])));
  const [skillDrafts, setSkillDrafts] = useState<Record<string, { name: string }>>(() => Object.fromEntries((data?.categories ?? []).flatMap((category) => category.skills.map((skill) => [skill.id, { name: skill.name }]))));
  const [newSkillNames, setNewSkillNames] = useState<Record<string, string>>({});
  const [draggedCategoryId, setDraggedCategoryId] = useState<string | null>(null);
  const [draggedSkill, setDraggedSkill] = useState<{ categoryId: string; id: string } | null>(null);
  const initializedDrafts = useRef(Boolean(data));

  useEffect(() => {
    if (!data || initializedDrafts.current) return;
    setIntro(data.profile.intro ?? '');
    setCategoryDrafts(Object.fromEntries(data.categories.map((category) => [category.id, category.name])));
    setSkillDrafts(Object.fromEntries(data.categories.flatMap((category) => category.skills.map((skill) => [skill.id, { name: skill.name }]))));
    initializedDrafts.current = true;
  }, [data]);
  const run: ProfileActionRunner = async (action, successMessage) => {
    setBusy(true);
    try {
      const result = await action();
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.profile });
      const message = typeof successMessage === 'function' ? successMessage(result) : successMessage;
      if (message) toast('success', message);
      return result !== null && result !== false;
    } catch (actionError) {
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.profile });
      toast('error', actionError instanceof Error ? actionError.message : 'The change could not be saved.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (profileQuery.isPending && !data) return <AdminProfileSkeleton />;
  if (!data) return <div className="p-4 border border-border rounded-[4px] text-error" role="alert"><p className="mt-0 mb-3">{profileQuery.error instanceof Error ? profileQuery.error.message : 'Profile data could not be loaded.'}</p><button className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" onClick={() => void profileQuery.refetch()}>Retry</button></div>;

  const categories = data.categories;
  const profilePhotoUrl = getProfilePhotoUrl(data.profile.photo_storage_path) ?? '/profile-placeholder.jpg';
  const addCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name) return;
    const result = await run(() => addSkillCategory(name, categories.length + 1), 'Skill category added.');
    if (result) {
      setCategoryName('');
      setIsAddingCategory(false);
    }
  };
  const saveCategoryName = (categoryId: string, value: string) => {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    const name = value.trim();
    if (!name) {
      setCategoryDrafts((current) => ({ ...current, [categoryId]: category.name }));
      toast('error', 'Category names cannot be empty.');
      return;
    }
    if (name === category.name) {
      setCategoryDrafts((current) => ({ ...current, [categoryId]: name }));
      return;
    }
    void run(() => renameSkillCategory(categoryId, name), 'Category saved.').then((saved) => {
      if (saved) setCategoryDrafts((current) => ({ ...current, [categoryId]: name }));
    });
  };
  const saveSkillName = (category: SkillCategory, skill: SkillEntry, value: string) => {
    const name = value.trim();
    if (!name) {
      setSkillDrafts((current) => ({ ...current, [skill.id]: { name: skill.name } }));
      toast('error', 'Skill names cannot be empty.');
      return;
    }
    if (name === skill.name) {
      setSkillDrafts((current) => ({ ...current, [skill.id]: { name } }));
      return;
    }
    void run(() => saveSkill({ id: skill.id, name, category_id: category.id, original_category_id: category.id }), 'Skill saved.').then((saved) => {
      if (saved) setSkillDrafts((current) => ({ ...current, [skill.id]: { name } }));
    });
  };
  const addSkill = async (event: FormEvent<HTMLFormElement>, categoryId: string) => {
    event.preventDefault();
    const name = (newSkillNames[categoryId] ?? '').trim();
    if (!name) return;
    const saved = await run(() => saveSkill({ category_id: categoryId, name }), 'Skill added.');
    if (saved) setNewSkillNames((current) => ({ ...current, [categoryId]: '' }));
  };
  const reorderCategories = (sourceId: string | null, targetId: string) => {
    if (!sourceId || sourceId === targetId || busy) return;
    const index = categories.findIndex((category) => category.id === sourceId);
    const target = categories.findIndex((category) => category.id === targetId);
    if (index < 0 || target < 0) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    void run(() => reorderSkillCategories(next.map((category) => category.id)), 'Category order saved.');
  };
  const reorderSkillItems = (categoryId: string, sourceId: string | null, targetId: string) => {
    if (!sourceId || sourceId === targetId || busy) return;
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    const index = category.skills.findIndex((skill) => skill.id === sourceId);
    const target = category.skills.findIndex((skill) => skill.id === targetId);
    if (index < 0 || target < 0) return;
    const next = [...category.skills];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    void run(() => reorderSkills(categoryId, next.map((skill) => skill.id)), 'Skill order saved.');
  };
  const moveCategoryByKey = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    reorderCategories(categories[index].id, categories[target].id);
  };
  const moveSkillByKey = (category: SkillCategory, displaySkills: SkillEntry[], index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= displaySkills.length) return;
    reorderSkillItems(category.id, displaySkills[index].id, displaySkills[target].id);
  };
  const moveSkillToCategory = (skillId: string, sourceCategoryId: string, targetCategoryId: string) => {
    if (!skillId || !sourceCategoryId || !targetCategoryId || sourceCategoryId === targetCategoryId || busy) return;
    const source = categories.find((category) => category.id === sourceCategoryId);
    const skill = source?.skills.find((item) => item.id === skillId);
    if (!skill) return;
    void run(() => saveSkill({ id: skill.id, name: skill.name, category_id: targetCategoryId, original_category_id: sourceCategoryId }), 'Skill moved.');
  };

  return <>
    {profileQuery.isError && data && <p className="text-error mt-0 mb-4" role="status">Could not refresh profile data. <button className="border-0 bg-transparent p-0 font-mono text-accent underline cursor-pointer" type="button" onClick={() => void profileQuery.refetch()}>Retry refresh</button></p>}
    <div className="grid max-w-[64rem] gap-5">
      <div className="grid grid-cols-2 items-stretch gap-5 max-[800px]:grid-cols-1">
      <section className="grid content-start gap-[0.85rem] min-w-0 rounded-[4px] border border-border bg-surface p-4 [&>h2]:m-0 [&>h2]:text-[1.2rem] [&_h3]:m-0 [&_h3]:font-mono [&_h3]:text-base" aria-labelledby="profile-intro-title">
        <h2 className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl" id="profile-intro-title">About me</h2>
        <textarea className={`${PROFILE_CONTROL_CLASS} max-w-[48rem] resize-y focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} id="profile-intro" aria-labelledby="profile-intro-title" rows={5} value={intro} onChange={(event) => setIntro(event.target.value)} />
        <button className="justify-self-start min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer mt-3 bg-accent text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" aria-label="Save About me" disabled={busy || intro === (data.profile.intro ?? '')} onClick={() => { void run(() => saveProfileIntro(intro), 'Introduction saved.').then((result) => { if (result) setIntro(intro.trim()); }); }}>Save</button>
      </section>

      <section className="grid content-start gap-[0.85rem] min-w-0 rounded-[4px] border border-border bg-surface p-4 [&>h2]:m-0 [&>h2]:text-[1.2rem]" aria-labelledby="profile-photo-title">
        <h2 className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl" id="profile-photo-title">Profile photo</h2>
        <div className="grid justify-items-start gap-3">
          <img className="h-40 w-32 rounded-[4px] border border-border object-cover" src={profilePhotoUrl} alt="Portrait of Tekeste Birhanu" onError={(event) => { event.currentTarget.src = '/profile-placeholder.jpg'; }} />
          <div className="flex items-center justify-start gap-2">
            <label className="relative inline-flex min-h-11 items-center overflow-hidden rounded-[4px] border border-accent px-4 py-[0.55rem] font-mono text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-[3px]">
              <span>Upload</span>
              <input className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Upload profile photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || Boolean(photoAction)} onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (!file) return;
                setPhotoAction('Uploading profile photo…');
                void run(() => uploadProfilePhoto(file), (result) => (result as { cleanupPending?: boolean }).cleanupPending
                  ? 'Profile photo saved. The previous image is queued for cleanup.'
                  : 'Profile photo uploaded.').finally(() => setPhotoAction(''));
              }} />
            </label>
            {data.profile.photo_storage_path && <button className="grid h-11 w-11 place-items-center rounded-[4px] border border-accent bg-transparent text-error hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="button" disabled={busy || Boolean(photoAction)} onClick={() => {
              void confirm('Remove the profile photo? The bundled placeholder will be used.', 'Remove photo').then((confirmed) => {
                if (confirmed) {
                  setPhotoAction('Removing profile photo…');
                  void run(() => removeProfilePhoto(), (result) => (result as { cleanupPending?: boolean }).cleanupPending
                    ? 'Profile photo removed. Its file is queued for cleanup.'
                    : 'Profile photo removed.').finally(() => setPhotoAction(''));
                }
              });
            }} aria-label="Remove profile photo" title="Remove profile photo"><AdminIcon name="trash" /></button>}
          </div>
          {photoAction && <p className="m-0 text-muted" role="status" aria-live="polite">{photoAction}</p>}
        </div>
        {data.profilePhotoCleanupPending > 0 && <p className="m-0 text-muted" role="status">{data.profilePhotoCleanupPending} old profile image {data.profilePhotoCleanupPending === 1 ? 'file is' : 'files are'} still queued for cleanup. <button className="border-0 bg-transparent p-0 font-mono text-accent underline cursor-pointer" type="button" disabled={busy || profileQuery.isFetching} onClick={() => void profileQuery.refetch()}>Retry cleanup</button></p>}
      </section>
      </div>

      <ProfileEntrySection kind="experience" title="Experience" items={data.experience} busy={busy} run={run} confirm={confirm} />

      <section className="grid content-start gap-[0.85rem] min-w-0 rounded-[4px] border border-border bg-surface p-4 [&>h2]:m-0 [&>h2]:text-[1.2rem] [&_h3]:m-0 [&_h3]:font-mono [&_h3]:text-base" aria-labelledby="profile-skills-title">
        <h2 className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl" id="profile-skills-title">Skills</h2>
        {categories.length === 0 && <p className="mt-8 border-t border-border py-4 text-muted mb-4">No skill categories yet.</p>}
        <ol className="m-0 grid grid-cols-2 items-stretch gap-3 p-0 list-none max-[800px]:grid-cols-1">
          {categories.map((category, categoryIndex) => <li className={`grid min-w-0 content-start gap-3 rounded-[4px] border border-border p-[0.9rem] ${draggedCategoryId === category.id ? 'opacity-[0.55]' : ''}`} key={category.id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); if (draggedSkill) moveSkillToCategory(draggedSkill.id, draggedSkill.categoryId, category.id); else reorderCategories(draggedCategoryId, category.id); setDraggedCategoryId(null); setDraggedSkill(null); }}
          >
            {(() => {
              const displaySkills = category.skills;
              return <>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-[0.65rem] [&>label]:justify-self-stretch [&>label]:text-left [&>.admin-profile-drag-handle]:row-start-1 [&>.admin-profile-drag-handle]:self-end">
              <button className="inline-flex w-[2.75rem] min-w-[2.75rem] min-h-[2.75rem] h-[2.75rem] items-center justify-center p-0 border border-border rounded-[4px] bg-surface text-muted cursor-grab text-[1.35rem] touch-none [&:hover:not(:disabled)]:border-accent [&:hover:not(:disabled)]:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] [&:hover:not(:disabled)]:text-text active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" draggable={!busy} aria-label={`Reorder ${category.name}, position ${categoryIndex + 1} of ${categories.length}. Use the up or down arrow key to move.`} aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder, or use arrow keys" onDragStart={(event) => { setDraggedCategoryId(category.id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', category.id); }} onDragEnd={() => setDraggedCategoryId(null)} onKeyDown={(event) => { if (event.key === 'ArrowUp') { event.preventDefault(); moveCategoryByKey(categoryIndex, -1); } else if (event.key === 'ArrowDown') { event.preventDefault(); moveCategoryByKey(categoryIndex, 1); } }}>⠿</button>
              <div className="grid gap-[0.35rem]"><label className={PROFILE_LABEL_CLASS} htmlFor={`category-${category.id}`}>Category name</label><div className="relative w-full max-w-[24rem]" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) saveCategoryName(category.id, categoryDrafts[category.id] ?? category.name); }}><input className={`${PROFILE_SKILL_CONTROL_CLASS} pr-12 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} id={`category-${category.id}`} value={categoryDrafts[category.id] ?? category.name} onChange={(event) => setCategoryDrafts((current) => ({ ...current, [category.id]: event.target.value }))} /><button className="absolute top-1/2 right-1 grid h-11 w-11 -translate-y-1/2 place-items-center border-0 bg-transparent text-muted hover:text-error focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed" type="button" disabled={busy} onClick={() => void run(() => deleteSkillCategory(category.id), 'Category and its skills removed.')} aria-label={`Delete category ${category.name} and its skills`} title="Delete category"><AdminIcon name="trash" /></button></div></div>
            </div>
            {displaySkills.length === 0 && <p className="text-muted text-[0.9rem] m-0 mb-3">No skills in this category yet.</p>}
            <ol className="m-0 grid list-none gap-3 p-0">
              {displaySkills.map((skill, skillIndex) => {
                const draft = skillDrafts[skill.id] ?? { name: skill.name };
                return <li className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-[0.65rem] rounded-[4px] border border-border bg-bg p-3 ${draggedSkill?.id === skill.id ? 'opacity-[0.55]' : ''}`} key={skill.id}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => { event.preventDefault(); event.stopPropagation(); if (draggedSkill?.categoryId === category.id) reorderSkillItems(category.id, draggedSkill.id, skill.id); else if (draggedSkill) moveSkillToCategory(draggedSkill.id, draggedSkill.categoryId, category.id); setDraggedSkill(null); }}
                >
                  <button className="inline-flex w-[2.75rem] min-w-[2.75rem] min-h-[2.75rem] h-[2.75rem] items-center justify-center p-0 border border-border rounded-[4px] bg-surface text-muted cursor-grab text-[1.35rem] touch-none [&:hover:not(:disabled)]:border-accent [&:hover:not(:disabled)]:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] [&:hover:not(:disabled)]:text-text active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" draggable={!busy} aria-label={`Reorder ${skill.name}, position ${skillIndex + 1} of ${displaySkills.length}. Use the up or down arrow key to move.`} aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder, or use arrow keys" onDragStart={(event) => { setDraggedSkill({ categoryId: category.id, id: skill.id }); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', skill.id); }} onDragEnd={() => setDraggedSkill(null)} onKeyDown={(event) => { if (event.key === 'ArrowUp') { event.preventDefault(); moveSkillByKey(category, displaySkills, skillIndex, -1); } else if (event.key === 'ArrowDown') { event.preventDefault(); moveSkillByKey(category, displaySkills, skillIndex, 1); } }}>⠿</button>
                  <div className="relative col-start-2 row-start-1 w-full max-w-[24rem]" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) saveSkillName(category, skill, skillDrafts[skill.id]?.name ?? skill.name); }}><label className="sr-only" htmlFor={`skill-${skill.id}`}>Skill name</label><input className={`${PROFILE_SKILL_CONTROL_CLASS} pr-12 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} id={`skill-${skill.id}`} value={draft.name} onChange={(event) => setSkillDrafts((current) => ({ ...current, [skill.id]: { name: event.target.value } }))} /><button className="absolute top-1/2 right-1 grid h-11 w-11 -translate-y-1/2 place-items-center border-0 bg-transparent text-muted hover:text-error focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed" type="button" disabled={busy} onClick={() => void run(() => deleteSkill(skill.id), 'Skill removed.')} aria-label={`Delete skill ${skill.name}`} title="Delete skill"><AdminIcon name="trash" /></button></div>
                </li>;
              })}
            </ol>
            <form className="admin-profile-add-skill" onSubmit={(event) => void addSkill(event, category.id)}>
              <label className={PROFILE_LABEL_CLASS} htmlFor={`new-skill-${category.id}`}>Add skill</label>
              <div className="relative w-[min(100%,24rem)]"><input className={`${PROFILE_SKILL_CONTROL_CLASS} pr-12 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} id={`new-skill-${category.id}`} value={newSkillNames[category.id] ?? ''} onChange={(event) => setNewSkillNames((current) => ({ ...current, [category.id]: event.target.value }))} required /><button className="absolute top-1/2 right-1 grid h-11 w-11 -translate-y-1/2 place-items-center border-0 bg-transparent text-accent hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed" type="submit" disabled={busy || !(newSkillNames[category.id] ?? '').trim()} aria-label={`Add skill to ${category.name}`} title="Add skill"><AdminIcon name="plus" /></button></div>
            </form>
              </>;
            })()}
          </li>)}
          <li className="min-w-0">
            {isAddingCategory ? (
              <form className="grid h-full min-h-40 content-center gap-3 rounded-[4px] border border-dashed border-border bg-surface-subtle p-[0.9rem]" onSubmit={addCategory}>
                <label className={PROFILE_LABEL_CLASS} htmlFor="new-skill-category">Category name</label>
                <input className={`${PROFILE_SKILL_CONTROL_CLASS} focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} id="new-skill-category" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} autoFocus required />
                <div className="flex justify-end gap-2">
                  <button className="min-h-11 rounded-[4px] border border-border bg-transparent px-4 font-mono text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" disabled={busy} onClick={() => { setCategoryName(''); setIsAddingCategory(false); }}>Cancel</button>
                  <button className="inline-flex min-h-11 items-center gap-2 rounded-[4px] border border-accent bg-transparent px-4 font-mono text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed" type="submit" disabled={busy || !categoryName.trim()}><AdminIcon name="plus" /> Add category</button>
                </div>
              </form>
            ) : (
              <button
                className="grid h-full min-h-40 w-full place-items-center rounded-[4px] border border-dashed border-accent bg-transparent text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_6%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                type="button"
                aria-label="Add skill category"
                title="Add skill category"
                disabled={busy}
                onClick={() => setIsAddingCategory(true)}
              >
                <AdminIcon name="plus" className="size-9" />
              </button>
            )}
          </li>
        </ol>
      </section>

    </div>
  </>;
}
