import { supabase } from './supabase.ts';
import { invalidatePublicPortfolioCache } from './public-content-cache.ts';
import type { Tables } from '../types/database.types.ts';

export type ProjectFormValues = {
  name: string;
  short_description: string;
  status: string;
  repository_url: string;
  live_demo_url: string;
  key_features: string;
};

type ProjectFormField = keyof ProjectFormValues;
type ProjectFormError = Partial<Record<ProjectFormField, string>>;
type Technology = Tables<'technologies'>;
type ProjectRpcResult = {
  deleted?: boolean;
  requires_confirmation?: boolean;
  not_found?: boolean;
  project_count?: number;
};

export const PROJECT_FIELDS = [
  ['name', 'Project name', true],
  ['short_description', 'Description', true],
  ['status', 'Status'],
  ['repository_url', 'Repository URL'],
  ['live_demo_url', 'Live demo URL'],
  ['key_features', 'Key features'],
] as const satisfies readonly (readonly [ProjectFormField, string, boolean?])[];

export const EMPTY_PROJECT: ProjectFormValues = {
  name: '',
  short_description: '',
  status: '',
  repository_url: '',
  live_demo_url: '',
  key_features: '',
};

export function validateProject(values: ProjectFormValues): ProjectFormError {
  const errors: ProjectFormError = {};
  if (!values.name.trim()) errors.name = 'Enter a project name.';
  if (!values.short_description.trim()) errors.short_description = 'Enter a description.';
  if (!['planning', 'in_progress', 'completed'].includes(values.status)) errors.status = 'Choose a project status.';
  for (const key of ['repository_url', 'live_demo_url'] as const) {
    const value = values[key].trim();
    if (!value) continue;
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    } catch {
      errors[key] = 'Enter a valid http or https URL.';
    }
  }
  return errors;
}

export async function getProjectEditorData(projectId: string | null) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const [projectResult, technologyResult, selectedResult] = await Promise.all([
    projectId
      ? supabase.from('projects').select('name, short_description, status, repository_url, live_demo_url, key_features').eq('id', projectId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from('technologies').select('id, name').order('name', { ascending: true }),
    projectId
      ? supabase.from('project_technologies').select('technology_id, sort_order').eq('project_id', projectId).order('sort_order')
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const result of [projectResult, technologyResult, selectedResult]) if (result.error) throw result.error;
  if (projectId && !projectResult.data) throw new Error('This project could not be found. It may have been deleted.');
  const uniqueTechnologies = new Map<string, Technology>();
  for (const row of technologyResult.data ?? []) {
    if (row.id && row.name) uniqueTechnologies.set(row.id, row);
  }
  const project: ProjectFormValues = projectResult.data
    ? {
        name: projectResult.data.name,
        short_description: projectResult.data.short_description,
        status: projectResult.data.status,
        repository_url: projectResult.data.repository_url ?? '',
        live_demo_url: projectResult.data.live_demo_url ?? '',
        key_features: projectResult.data.key_features ?? '',
      }
    : { ...EMPTY_PROJECT };
  return {
    project,
    technologies: [...uniqueTechnologies.values()].sort((a, b) => a.name.localeCompare(b.name)),
    selectedTechnologyIds: (selectedResult.data ?? []).map((item) => item.technology_id),
  };
}

export async function deleteReusableTechnology(technologyId: string, confirmedProjectCount?: number) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const args = {
    p_technology_id: technologyId,
    p_confirmed_project_count: confirmedProjectCount ?? null,
  };
  const { data, error } = await supabase.rpc('delete_admin_technology', args);
  if (error) throw error;
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error('The technology response was invalid.');
  const result = data as ProjectRpcResult;
  if (!result.deleted && !result.requires_confirmation && !result.not_found) {
    throw new Error('The technology could not be deleted. Try again.');
  }
  if (result.deleted) invalidatePublicPortfolioCache();
  return result;
}

export async function saveProject(projectId: string | null, values: ProjectFormValues, technologyIds: string[], newTechnologyNames: string[]) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const project: Record<ProjectFormField, string | null> = Object.fromEntries(
    PROJECT_FIELDS.map(([key]) => [key, values[key].trim() || null]),
  ) as Record<ProjectFormField, string | null>;
  const { data, error } = await supabase.rpc('save_admin_project', {
    p_project_id: projectId,
    p_project: project,
    p_technology_ids: technologyIds,
    p_new_technology_names: newTechnologyNames,
  });
  if (error) throw error;
  invalidatePublicPortfolioCache();
  return data;
}

export async function saveProjectTechnologyOrder(projectId: string, technologyOrder: string[], newTechnologyNames: string[]) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const newNames = new Set(newTechnologyNames.map((name) => name.toLocaleLowerCase()));
  const { data: technologies, error: technologyError } = await supabase.from('technologies').select('id, name');
  if (technologyError) throw technologyError;
  const idByName = new Map((technologies ?? []).map((technology) => [technology.name.toLocaleLowerCase(), technology.id]));
  const orderedIds = technologyOrder.map((token) => {
    if (token.startsWith('technology:')) return token.slice('technology:'.length);
    if (token.startsWith('new:')) {
      const name = token.slice('new:'.length);
      if (!newNames.has(name.toLocaleLowerCase())) return null;
      return idByName.get(name.toLocaleLowerCase()) ?? null;
    }
    return null;
  }).filter((id): id is string => Boolean(id));
  const uniqueIds = [...new Set(orderedIds)];
  if (uniqueIds.length !== technologyOrder.length) throw new Error('Could not resolve the project technology order. Your project is saved; retry to save its technology order.');
  if (uniqueIds.length === 0) return;
  const { error } = await supabase.from('project_technologies').upsert(
    uniqueIds.map((technology_id, sort_order) => ({ project_id: projectId, technology_id, sort_order })),
    { onConflict: 'project_id,technology_id' },
  );
  if (error) throw error;
  invalidatePublicPortfolioCache();
}

export async function permanentlyDeleteProject(projectId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const [mediaResult, cleanupResult] = await Promise.all([
    supabase.from('project_media').select('storage_path').eq('project_id', projectId),
    supabase.from('project_media_cleanup').select('storage_path').eq('project_id', projectId),
  ]);
  if (mediaResult.error || cleanupResult.error) throw new Error('Could not check all project files. The project has not been deleted.');
  const paths = [...new Set([
    ...(mediaResult.data ?? []).map((item) => item.storage_path),
    ...(cleanupResult.data ?? []).map((item) => item.storage_path),
  ].filter((path): path is string => Boolean(path)))];
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from('project-media').remove(paths);
    if (storageError) throw new Error('Some project files could not be removed. The project is still saved; retry deletion.');
  }
  const { data, error } = await supabase.from('projects').delete().eq('id', projectId).select('id').maybeSingle();
  if (error || !data) throw new Error('The files were removed, but the project record could not be deleted. Retry deletion to finish.');
  invalidatePublicPortfolioCache();
}
