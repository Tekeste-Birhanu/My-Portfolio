import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AdminProfileSkeleton } from '../../shared/components/Skeletons.tsx';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminQueryKeys } from '../shared/query-client.ts';
import { useConfirm, useToast } from '../../shared/components/Toast.tsx';
import { AdminIcon } from '../../shared/components/Icon.tsx';
import { ProfileEntrySection } from './ExperienceEditor.tsx';
import { ProfilePhotoEditor } from './ProfilePhotoEditor.tsx';
import { PROFILE_CONTROL_CLASS, PROFILE_LABEL_CLASS, PROFILE_SKILL_CONTROL_CLASS } from './profile-shared.ts';
import type { ProfileActionRunner, SkillCategory, SkillEntry } from './profile-shared.ts';
import {
  addSkillCategory,
  deleteSkill,
  deleteSkillCategory,
  getProfileEditorData,
  getProfilePhotoUrl,
  reorderSkillCategories,
  reorderSkills,
  renameSkillCategory,
  saveProfileIntro,
  saveSkill,
} from '../../lib/profile-admin.ts';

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

      <ProfilePhotoEditor photoUrl={profilePhotoUrl} storagePath={data.profile.photo_storage_path} cleanupPending={data.profilePhotoCleanupPending} busy={busy} fetching={profileQuery.isFetching} photoAction={photoAction} setPhotoAction={setPhotoAction} run={run} confirm={confirm} onRetry={() => void profileQuery.refetch()} />
      </div>

      <ProfileEntrySection kind="experience" title="Experience" items={data.experience} busy={busy} run={run} confirm={confirm} />

      <section className="grid content-start gap-[0.85rem] min-w-0 rounded-[4px] border border-border bg-surface p-4 [&>h2]:m-0 [&>h2]:text-[1.2rem] [&_h3]:m-0 [&_h3]:font-mono [&_h3]:text-base" aria-labelledby="profile-skills-title">
        <h2 className="font-mono font-medium leading-[1.25] text-text mt-0 mb-4 text-xl" id="profile-skills-title">Skills</h2>
        {categories.length === 0 && <p className="mt-8 border-t border-border py-4 text-muted mb-4">No skill categories yet.</p>}
        <ol className="m-0 grid grid-cols-3 items-start gap-3 p-0 list-none max-[1023px]:grid-cols-2 max-[639px]:grid-cols-1">
          {categories.map((category, categoryIndex) => <li className={`grid min-w-0 content-start gap-3 rounded-[4px] border border-border p-[0.9rem] ${draggedCategoryId === category.id ? 'opacity-[0.55]' : ''}`} key={category.id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); if (draggedSkill) moveSkillToCategory(draggedSkill.id, draggedSkill.categoryId, category.id); else reorderCategories(draggedCategoryId, category.id); setDraggedCategoryId(null); setDraggedSkill(null); }}
          >
            {(() => {
              const displaySkills = category.skills;
              return <>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-2 [&>label]:justify-self-stretch [&>label]:text-left [&>.admin-profile-drag-handle]:row-start-1 [&>.admin-profile-drag-handle]:self-end">
              <button className="inline-flex w-[2.75rem] min-w-[2.75rem] min-h-[2.75rem] h-[2.75rem] items-center justify-center p-0 border-0 rounded-[4px] bg-transparent text-muted cursor-grab text-[1.35rem] touch-none hover:text-accent active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" draggable={!busy} aria-label={`Reorder ${category.name}, position ${categoryIndex + 1} of ${categories.length}. Use the up or down arrow key to move.`} aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder, or use arrow keys" onDragStart={(event) => { setDraggedCategoryId(category.id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', category.id); }} onDragEnd={() => setDraggedCategoryId(null)} onKeyDown={(event) => { if (event.key === 'ArrowUp') { event.preventDefault(); moveCategoryByKey(categoryIndex, -1); } else if (event.key === 'ArrowDown') { event.preventDefault(); moveCategoryByKey(categoryIndex, 1); } }}>⠿</button>
              <div className="grid gap-[0.35rem]"><label className={PROFILE_LABEL_CLASS} htmlFor={`category-${category.id}`}>Category name</label><div className="relative w-full max-w-[24rem]" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) saveCategoryName(category.id, categoryDrafts[category.id] ?? category.name); }}><input className={`${PROFILE_SKILL_CONTROL_CLASS} pr-12 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`} id={`category-${category.id}`} value={categoryDrafts[category.id] ?? category.name} onChange={(event) => setCategoryDrafts((current) => ({ ...current, [category.id]: event.target.value }))} /><button className="group absolute top-1/2 right-1 grid h-11 w-11 -translate-y-1/2 place-items-center border-0 bg-transparent text-muted hover:text-error focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed" type="button" disabled={busy} onClick={() => void run(() => deleteSkillCategory(category.id), 'Category and its skills removed.')} aria-label={`Delete category ${category.name} and its skills`} title="Delete category"><AdminIcon name="close" className="size-3 opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" /></button></div></div>
            </div>
            {displaySkills.length === 0 && <p className="text-muted text-[0.9rem] m-0 mb-3">No skills in this category yet.</p>}
            <ol className="m-0 grid list-none divide-y divide-border border-y border-border p-0">
              {displaySkills.map((skill, skillIndex) => {
                const draft = skillDrafts[skill.id] ?? { name: skill.name };
                return <li className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 py-1 ${draggedSkill?.id === skill.id ? 'opacity-[0.55]' : ''}`} key={skill.id}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => { event.preventDefault(); event.stopPropagation(); if (draggedSkill?.categoryId === category.id) reorderSkillItems(category.id, draggedSkill.id, skill.id); else if (draggedSkill) moveSkillToCategory(draggedSkill.id, draggedSkill.categoryId, category.id); setDraggedSkill(null); }}
                >
                  <button className="inline-flex w-[2.75rem] min-w-[2.75rem] min-h-[2.75rem] h-[2.75rem] items-center justify-center p-0 border-0 rounded-[4px] bg-transparent text-muted cursor-grab text-[1.35rem] touch-none hover:text-accent active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]" type="button" draggable={!busy} aria-label={`Reorder ${skill.name}, position ${skillIndex + 1} of ${displaySkills.length}. Use the up or down arrow key to move.`} aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder, or use arrow keys" onDragStart={(event) => { setDraggedSkill({ categoryId: category.id, id: skill.id }); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', skill.id); }} onDragEnd={() => setDraggedSkill(null)} onKeyDown={(event) => { if (event.key === 'ArrowUp') { event.preventDefault(); moveSkillByKey(category, displaySkills, skillIndex, -1); } else if (event.key === 'ArrowDown') { event.preventDefault(); moveSkillByKey(category, displaySkills, skillIndex, 1); } }}>⠿</button>
                  <div className="relative col-start-2 row-start-1 w-full" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) saveSkillName(category, skill, skillDrafts[skill.id]?.name ?? skill.name); }}><label className="sr-only" htmlFor={`skill-${skill.id}`}>Skill name</label><input className={`${PROFILE_SKILL_CONTROL_CLASS} min-h-11 rounded-none border-0 bg-transparent px-2 pr-12 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]`} id={`skill-${skill.id}`} value={draft.name} onChange={(event) => setSkillDrafts((current) => ({ ...current, [skill.id]: { name: event.target.value } }))} /><button className="group absolute top-1/2 right-0 grid h-11 w-11 -translate-y-1/2 place-items-center border-0 bg-transparent text-muted hover:text-error focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed" type="button" disabled={busy} onClick={() => void run(() => deleteSkill(skill.id), 'Skill removed.')} aria-label={`Delete skill ${skill.name}`} title="Delete skill"><AdminIcon name="close" className="size-3 opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" /></button></div>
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
