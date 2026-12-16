import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { addDays, zonedToIso } from '../lib/time';
import { api } from './api';
import { useCtx, useSession } from './session';

export function useInvalidate() {
  const qc = useQueryClient();
  return useCallback((...keys: string[]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] }))), [qc]);
}

/** Estados de los últimos 60 días del espacio actual (los dos miembros). */
export function useMoods() {
  const { space, today, tz } = useCtx();
  return useQuery({
    queryKey: ['moods', space.id],
    queryFn: () => api().listMoods(zonedToIso(addDays(today, -60), '00:00', tz), 1000),
  });
}

export function useGestures() {
  const { space, today, tz } = useCtx();
  return useQuery({
    queryKey: ['gestures', space.id],
    queryFn: () => api().listGestures(zonedToIso(addDays(today, -60), '00:00', tz)),
  });
}

export function useAlerts() {
  const { space } = useCtx();
  return useQuery({ queryKey: ['alerts', space.id], queryFn: () => api().listActiveAlerts() });
}

export function useDaily() {
  const { space, today } = useCtx();
  return useQuery({ queryKey: ['daily', space.id, today], queryFn: () => api().ensureDaily() });
}

export function useActivities() {
  const { space } = useCtx();
  return useQuery({ queryKey: ['activities', space.id], queryFn: () => api().listActivities() });
}

export function useActivity(id: string | undefined) {
  return useQuery({ queryKey: ['activity', id], queryFn: () => api().getActivity(id!), enabled: !!id });
}

export function useTopicPrefs() {
  const { space, partner } = useCtx();
  return useQuery({ queryKey: ['topicPrefs', space.id, partner?.id ?? null], queryFn: () => api().getTopicPrefs() });
}

export function useNotes() {
  const { space } = useCtx();
  return useQuery({ queryKey: ['notes', space.id], queryFn: () => api().listNotes() });
}

export function useMemories() {
  const { space } = useCtx();
  return useQuery({ queryKey: ['memories', space.id], queryFn: () => api().listMemories() });
}

export function useNotices() {
  const { space } = useCtx();
  return useQuery({ queryKey: ['notices', space.id], queryFn: () => api().listNotices() });
}

export function useSettings() {
  const { me } = useCtx();
  return useQuery({ queryKey: ['settings', me.id], queryFn: () => api().getSettings() });
}

export function useDistance() {
  const { space, partner } = useCtx();
  return useQuery({ queryKey: ['distance', space.id, partner?.id ?? null], queryFn: () => api().getDistance() });
}

export function useStats() {
  const { space } = useCtx();
  return useQuery({ queryKey: ['stats', space.id], queryFn: () => api().getStats() });
}

export function useInvites() {
  const { space } = useCtx();
  return useQuery({ queryKey: ['invites', space.id], queryFn: () => api().listMyInvites() });
}

export function useArchive() {
  const { me } = useCtx();
  return useQuery({ queryKey: ['archive', me.id], queryFn: () => api().myArchive() });
}

/** URL temporal de un archivo privado (firmada en Supabase, local en la demo). */
export function useFileUrl(path: string | null | undefined, bucket: 'lovi-privado' | 'avatares' = 'lovi-privado') {
  const s = useSession();
  return useQuery({
    queryKey: ['file', bucket, path, s.uid],
    queryFn: () => api().fileUrl(path!, bucket),
    enabled: !!path && !!s.uid,
    staleTime: 40 * 60e3,
    gcTime: 45 * 60e3,
    retry: false,
  });
}
