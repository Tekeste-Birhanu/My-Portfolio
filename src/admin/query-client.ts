import { QueryClient } from '@tanstack/react-query';

export const adminQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      gcTime: 30 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const adminQueryKeys = {
  projects: ['admin', 'projects'] as const,
  projectEditor: (projectId: string | null) => ['admin', 'project-editor', projectId] as const,
  projectMedia: (projectId: string | null) => ['admin', 'project-media', projectId] as const,
  profile: ['admin', 'profile'] as const,
  contact: ['admin', 'contact'] as const,
  message: (messageId: string | undefined) => ['admin', 'message', messageId] as const,
};
