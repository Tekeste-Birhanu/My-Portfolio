import { supabase } from './supabase.ts';
import { invalidatePublicPortfolioCache } from './public-content-cache.ts';
import type { Tables, TablesInsert } from '../types/database.types.ts';

type ExperienceEntry = Pick<Tables<'experience_entries'>, 'id' | 'organization' | 'role' | 'date_range' | 'description' | 'sort_order'>;
type Skill = Pick<Tables<'skills'>, 'id' | 'name' | 'sort_order' | 'category_id'>;
type ProfileEntryInput = Partial<Pick<ExperienceEntry, 'organization' | 'role' | 'date_range' | 'description'>> & { id?: string };
type SkillInput = Pick<Skill, 'name' | 'category_id'> & { id?: string; original_category_id?: string };

function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

function unwrap<T>({ data, error }: { data: T; error: unknown }) {
  if (error) throw error;
  return data;
}

function ordered<T extends { sort_order: number }>(items: readonly T[] | null = []): T[] {
  return [...(items ?? [])].sort((left, right) => left.sort_order - right.sort_order);
}

export async function getProfileEditorData() {
  const db = client();
  const [profileResult, experienceResult, categoryResult, cleanupResult] = await Promise.all([
    db.from('profile_content').select('intro, photo_storage_path').eq('id', true).single(),
    db.from('experience_entries').select('id, organization, role, date_range, description, sort_order').order('sort_order', { ascending: false }),
    db.from('skill_categories').select('id, name, sort_order, skills(id, name, sort_order, category_id)').order('sort_order', { ascending: true }),
    db.from('profile_media_cleanup').select('id, storage_path').eq('bucket_id', 'profile-photo').order('created_at', { ascending: true }),
  ]);
  const profile = unwrap(profileResult);
  if (!profile) throw new Error('Profile data could not be found.');
  const experience = ordered(unwrap(experienceResult));
  const categories = ordered(unwrap(categoryResult)).map((category) => ({
    ...category,
    skills: ordered(category.skills),
  }));
  const profilePhotoCleanupPending = await retryProfilePhotoCleanups(unwrap(cleanupResult) ?? []);
  return { profile, experience, categories, profilePhotoCleanupPending };
}

export async function saveProfileIntro(intro: string): Promise<void> {
  unwrap(await client().from('profile_content').update({ intro: intro.trim() || null, updated_at: new Date().toISOString() }).eq('id', true));
  invalidatePublicPortfolioCache();
}

type ProfileEntryKind = 'experience';
const EXPERIENCE_FIELDS = ['organization', 'role', 'date_range', 'description'] as const;

const PROFILE_PHOTO_RULES = {
  'image/jpeg': { extension: 'jpg', maxBytes: 5 * 1024 * 1024 },
  'image/png': { extension: 'png', maxBytes: 5 * 1024 * 1024 },
  'image/webp': { extension: 'webp', maxBytes: 5 * 1024 * 1024 },
} as const;

type ProfilePhotoCleanup = Pick<Tables<'profile_media_cleanup'>, 'id' | 'storage_path'>;

function photoRule(file: File) {
  const rule = PROFILE_PHOTO_RULES[file.type as keyof typeof PROFILE_PHOTO_RULES];
  if (!rule) throw new Error('Choose a JPG, PNG, or WebP image.');
  if (!file.size) throw new Error('The selected image is empty.');
  if (file.size > rule.maxBytes) throw new Error('Profile images must be 5 MB or smaller.');
  return rule;
}

async function removeOrQueueProfilePhoto(path: string): Promise<boolean> {
  const db = client();
  const { error: removeError } = await db.storage.from('profile-photo').remove([path]);
  if (!removeError) return false;
  const { error: queueError } = await db.from('profile_media_cleanup').upsert(
    { bucket_id: 'profile-photo', storage_path: path },
    { onConflict: 'storage_path' },
  );
  if (queueError) {
    throw new Error(`The profile image changed, but its previous file could not be removed or queued for cleanup. Remove it from the profile-photo bucket manually. ${removeError.message} ${queueError.message}`);
  }
  return true;
}

async function retryProfilePhotoCleanups(cleanups: ProfilePhotoCleanup[]): Promise<number> {
  const db = client();
  for (const cleanup of cleanups) {
    const { error: removeError } = await db.storage.from('profile-photo').remove([cleanup.storage_path]);
    if (removeError) continue;
    await db.from('profile_media_cleanup').delete().eq('id', cleanup.id);
  }
  const { data, error } = await db.from('profile_media_cleanup').select('id').eq('bucket_id', 'profile-photo');
  if (error) throw error;
  return data?.length ?? 0;
}

export function getProfilePhotoUrl(path: string | null): string | null {
  if (!path) return null;
  return client().storage.from('profile-photo').getPublicUrl(path).data.publicUrl;
}

export async function uploadProfilePhoto(file: File): Promise<{ cleanupPending: boolean }> {
  const db = client();
  const rule = photoRule(file);
  const path = `profile/${crypto.randomUUID()}.${rule.extension}`;
  const { error: uploadError } = await db.storage.from('profile-photo').upload(path, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { data: currentProfile, error: readError } = await db.from('profile_content').select('photo_storage_path').eq('id', true).single();
  if (readError) {
    const cleanupPending = await removeOrQueueProfilePhoto(path);
    throw new Error(`The image uploaded, but the profile could not be read. ${cleanupPending ? 'The new image is queued for cleanup.' : 'The new image was removed.'} ${readError.message}`);
  }

  const { error: saveError } = await db.from('profile_content').update({ photo_storage_path: path, updated_at: new Date().toISOString() }).eq('id', true);
  if (saveError) {
    const cleanupPending = await removeOrQueueProfilePhoto(path);
    throw new Error(`The image uploaded, but its profile path could not be saved. ${cleanupPending ? 'The new image is queued for cleanup.' : 'The new image was removed.'} The previous image is unchanged. ${saveError.message}`);
  }

  invalidatePublicPortfolioCache();
  const cleanupPending = currentProfile.photo_storage_path
    ? await removeOrQueueProfilePhoto(currentProfile.photo_storage_path)
    : false;
  return { cleanupPending };
}

export async function removeProfilePhoto(): Promise<{ cleanupPending: boolean }> {
  const db = client();
  const { data: currentProfile, error: readError } = await db.from('profile_content').select('photo_storage_path').eq('id', true).single();
  if (readError) throw readError;
  if (!currentProfile.photo_storage_path) return { cleanupPending: false };
  const { error: clearError } = await db.from('profile_content').update({ photo_storage_path: null, updated_at: new Date().toISOString() }).eq('id', true);
  if (clearError) throw clearError;
  invalidatePublicPortfolioCache();
  return { cleanupPending: await removeOrQueueProfilePhoto(currentProfile.photo_storage_path) };
}

function entryConfig(kind: string) {
  if (kind === 'experience') return { table: 'experience_entries' as const, fields: EXPERIENCE_FIELDS };
  throw new Error('Unknown profile entry type.');
}

export async function saveProfileEntry(kind: string, entry: ProfileEntryInput): Promise<void> {
  const config = entryConfig(kind);
  const values: TablesInsert<'experience_entries'> = {
    organization: String(entry.organization ?? '').trim(),
    role: String(entry.role ?? '').trim(),
    date_range: String(entry.date_range ?? '').trim() || null,
    description: String(entry.description ?? '').trim() || null,
  };
  for (const required of config.fields.slice(0, 2)) {
    if (!values[required]) throw new Error('Complete the required fields before saving.');
  }
  const db = client();
  if (entry.id) unwrap(await db.from(config.table).update({ ...values, updated_at: new Date().toISOString() }).eq('id', entry.id));
  else {
    const { data: newestEntry, error } = await db.from(config.table).select('sort_order').order('sort_order', { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    unwrap(await db.from(config.table).insert({ ...values, sort_order: (newestEntry?.sort_order ?? 0) + 1 }));
  }
  invalidatePublicPortfolioCache();
}

export async function deleteProfileEntry(kind: string, id: string): Promise<void> {
  const { table } = entryConfig(kind);
  unwrap(await client().from(table).delete().eq('id', id));
  invalidatePublicPortfolioCache();
}

export async function reorderProfileEntries(kind: string, ids: string[]): Promise<void> {
  const { table } = entryConfig(kind);
  const db = client();
  const results = await Promise.all(ids.map((id, index) => db.from(table).update({ sort_order: ids.length - index }).eq('id', id)));
  const failure = results.find((result) => result.error);
  if (failure) throw failure.error;
  invalidatePublicPortfolioCache();
}

export async function addSkillCategory(name: string, sortOrder: number): Promise<void> {
  unwrap(await client().from('skill_categories').insert({ name: name.trim(), sort_order: sortOrder }));
  invalidatePublicPortfolioCache();
}

export async function renameSkillCategory(id: string, name: string): Promise<void> {
  if (!name.trim()) throw new Error('Category name is required.');
  unwrap(await client().from('skill_categories').update({ name: name.trim(), updated_at: new Date().toISOString() }).eq('id', id));
  invalidatePublicPortfolioCache();
}

export async function reorderSkillCategories(ids: string[]): Promise<void> {
  const db = client();
  const results = await Promise.all(ids.map((id, index) => db.from('skill_categories').update({ sort_order: index + 1 }).eq('id', id)));
  const failure = results.find((result) => result.error);
  if (failure) throw failure.error;
  invalidatePublicPortfolioCache();
}

export async function deleteSkillCategory(id: string): Promise<void> {
  const db = client();
  const remaining = unwrap(await db.from('skill_categories').select('id').neq('id', id).order('sort_order', { ascending: true }).order('created_at', { ascending: true }));
  unwrap(await db.from('skill_categories').delete().eq('id', id));
  await reorderSkillCategories((remaining ?? []).map((category) => category.id));
}

export async function saveSkill(skill: SkillInput): Promise<void> {
  const name = skill.name.trim();
  if (!name) throw new Error('Skill name is required.');
  const db = client();
  if (skill.id) {
    const changes: TablesInsert<'skills'> = { name, category_id: skill.category_id, updated_at: new Date().toISOString() };
    if (skill.original_category_id !== skill.category_id) {
      const { count, error } = await db.from('skills').select('id', { count: 'exact', head: true }).eq('category_id', skill.category_id);
      if (error) throw error;
      changes.sort_order = (count ?? 0) + 1;
    }
    unwrap(await db.from('skills').update(changes).eq('id', skill.id));
  } else {
    const { count, error } = await db.from('skills').select('id', { count: 'exact', head: true }).eq('category_id', skill.category_id);
    if (error) throw error;
    unwrap(await db.from('skills').insert({ category_id: skill.category_id, name, sort_order: (count ?? 0) + 1 }));
  }
  invalidatePublicPortfolioCache();
}

export async function reorderSkills(categoryId: string, ids: string[]): Promise<void> {
  const db = client();
  const results = await Promise.all(ids.map((id, index) => db.from('skills').update({ sort_order: index + 1 }).eq('id', id).eq('category_id', categoryId)));
  const failure = results.find((result) => result.error);
  if (failure) throw failure.error;
  invalidatePublicPortfolioCache();
}

export async function deleteSkill(id: string): Promise<void> {
  const db = client();
  const skill = unwrap(await db.from('skills').select('category_id').eq('id', id).single());
  if (!skill) throw new Error('Skill could not be found.');
  unwrap(await db.from('skills').delete().eq('id', id));
  const remaining = unwrap(await db.from('skills').select('id').eq('category_id', skill.category_id).order('sort_order', { ascending: true }).order('created_at', { ascending: true }));
  await reorderSkills(skill.category_id, (remaining ?? []).map((item) => item.id));
}
