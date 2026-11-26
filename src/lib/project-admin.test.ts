import { beforeEach, describe, expect, it, vi } from 'vitest';

const { supabaseMock } = vi.hoisted(() => ({
  supabaseMock: { from: vi.fn(), rpc: vi.fn() },
}));

vi.mock('./supabase.ts', () => ({ supabase: supabaseMock }));

import { deleteReusableTechnology, getProjectEditorData } from './project-admin.ts';

describe('getProjectEditorData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads reusable technologies and the project-specific selected IDs', async () => {
    const results = {
      projects: { data: { name: 'Portfolio', short_description: 'A site', status: 'completed' }, error: null },
      technologies: {
        data: [
          { id: 'react-id', name: 'React' },
          { id: 'vite-id', name: 'Vite' },
        ],
        error: null,
      },
      project_technologies: {
        data: [{ technology_id: 'react-id', sort_order: 1 }],
        error: null,
      },
    };

    supabaseMock.from.mockImplementation((table: keyof typeof results) => {
      const tableResult = results[table];
      const query = {
        select: vi.fn(() => query),
        eq: vi.fn(() => query),
        order: vi.fn(() => query),
        maybeSingle: vi.fn(async () => tableResult),
        then: (resolve: (value: typeof tableResult) => unknown, reject?: (reason: unknown) => unknown) => Promise.resolve(tableResult).then(resolve, reject),
      };
      return query;
    });

    const result = await getProjectEditorData('project-id');

    expect(result.technologies).toEqual([
      { id: 'react-id', name: 'React' },
      { id: 'vite-id', name: 'Vite' },
    ]);
    expect(result.selectedTechnologyIds).toEqual(['react-id']);
    expect(supabaseMock.from).toHaveBeenCalledWith('technologies');
    expect(supabaseMock.from).toHaveBeenCalledWith('project_technologies');
  });

  it('returns the linked project count when deletion needs confirmation', async () => {
    supabaseMock.rpc.mockResolvedValue({
      data: { deleted: false, requires_confirmation: true, project_count: 3 },
      error: null,
    });

    await expect(deleteReusableTechnology('react-id')).resolves.toEqual({
      deleted: false,
      requires_confirmation: true,
      project_count: 3,
    });
    expect(supabaseMock.rpc).toHaveBeenCalledWith('delete_admin_technology', {
      p_technology_id: 'react-id',
      p_confirmed_project_count: null,
    });
  });

  it('deletes after the confirmed linked project count is sent to the RPC', async () => {
    supabaseMock.rpc.mockResolvedValue({
      data: { deleted: true, project_count: 3 },
      error: null,
    });

    await expect(deleteReusableTechnology('react-id', 3)).resolves.toEqual({
      deleted: true,
      project_count: 3,
    });
    expect(supabaseMock.rpc).toHaveBeenCalledWith('delete_admin_technology', {
      p_technology_id: 'react-id',
      p_confirmed_project_count: 3,
    });
  });
});
