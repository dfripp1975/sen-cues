import { useCallback, useEffect, useState } from 'react';
import * as repo from '@/storage/repo';
import { EventProject, SavedDocument, SavedTemplate, DownloadRecord } from '@/storage/types';

function useLive<T>(loader: () => Promise<T>, initial: T): { data: T; loading: boolean; error: string | null; reload: () => void } {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    loader()
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Storage error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    load();
    return repo.subscribeData(load);
  }, [load]);
  return { data, loading, error, reload: load };
}

export const useProjects = () => useLive<EventProject[]>(repo.listProjects, []);
export const useDocuments = () => useLive<SavedDocument[]>(repo.listDocuments, []);
export const useTemplates = () => useLive<SavedTemplate[]>(repo.listTemplates, []);
export const useDownloads = () => useLive<DownloadRecord[]>(repo.listDownloads, []);

export function useProject(id: string | null | undefined) {
  const [project, setProject] = useState<EventProject | null | undefined>(undefined);
  useEffect(() => {
    if (!id) {
      setProject(null);
      return;
    }
    let alive = true;
    const load = () => repo.getProject(id).then((p) => alive && setProject(p ?? null)).catch(() => alive && setProject(null));
    load();
    const unsub = repo.subscribeData(load);
    return () => {
      alive = false;
      unsub();
    };
  }, [id]);
  return project;
}
