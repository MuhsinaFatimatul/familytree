import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from './api'
import type { Member, Event, Album, Announcement, Draw, FamilySettings, BillingResult } from '@/types'

export const useMembers = () =>
  useQuery<Member[]>({ queryKey: ['members'], queryFn: () => api.get('/members').then(r => r.data) })

export const useMember = (id: number | null) =>
  useQuery<Member>({ queryKey: ['member', id], queryFn: () => api.get(`/members/${id}`).then(r => r.data), enabled: !!id })

export const useEvents = () =>
  useQuery<Event[]>({ queryKey: ['events'], queryFn: () => api.get('/events').then(r => r.data) })

export const useEvent = (id: number | null) =>
  useQuery<Event>({ queryKey: ['event', id], queryFn: () => api.get(`/events/${id}`).then(r => r.data), enabled: !!id })

export const useEventBilling = (id: number | null) =>
  useQuery<BillingResult>({ queryKey: ['billing', id], queryFn: () => api.get(`/events/${id}/billing`).then(r => r.data), enabled: !!id })

export const useAlbums = () =>
  useQuery<Album[]>({ queryKey: ['albums'], queryFn: () => api.get('/albums').then(r => r.data) })

export const useAlbum = (id: number | null) =>
  useQuery<Album>({ queryKey: ['album', id], queryFn: () => api.get(`/albums/${id}`).then(r => r.data), enabled: !!id })

export const useAnnouncements = () =>
  useQuery<Announcement[]>({ queryKey: ['announcements'], queryFn: () => api.get('/announcements').then(r => r.data) })

export const useDraws = () =>
  useQuery<Draw[]>({ queryKey: ['draws'], queryFn: () => api.get('/draws').then(r => r.data) })

export const useSettings = () =>
  useQuery<FamilySettings>({ queryKey: ['settings'], queryFn: () => api.get('/settings').then(r => r.data) })

export const useAuth = () =>
  useQuery({ queryKey: ['auth'], queryFn: () => api.get('/auth/me').then(r => r.data), retry: false })

export const useLogin = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { username: string; password: string }) => api.post('/auth/login', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['auth'] }) },
  })
}

export const useLogout = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['auth'] }) },
  })
}

export const useCreateMember = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Member> & { parent_ids?: number[] }) => api.post('/members', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['members'] }) },
  })
}

export const useUpdateMember = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Record<string, unknown>) => api.patch(`/members/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['members'] }) },
  })
}

export const useDeleteMember = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/members/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['members'] }) },
  })
}

export const useUploadMemberPhoto = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ memberId, file }: { memberId: number; file: File }) => {
      const fd = new FormData()
      fd.append('file', file)
      return api.post(`/members/${memberId}/photo`, fd)
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['members'] }) },
  })
}

export const useCreateEvent = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/events', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['events'] }) },
  })
}

export const useUpdateAttendance = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ eventId, updates }: { eventId: number; updates: Record<number, boolean> }) =>
      api.put(`/events/${eventId}/attendance`, { updates }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] })
      qc.invalidateQueries({ queryKey: ['billing'] })
    },
  })
}

export const useCreateDraw = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { draw_type: string; pool: string }) => api.post('/draws', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['draws'] }) },
  })
}

export const useCreateAlbum = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; type: string; date_display?: string }) => api.post('/albums', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['albums'] }) },
  })
}

export const useUploadPhoto = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ albumId, file, caption }: { albumId: number; file: File; caption?: string }) => {
      const fd = new FormData()
      fd.append('file', file)
      if (caption) fd.append('caption', caption)
      return api.post(`/albums/${albumId}/photos`, fd)
    },
    onSuccess: (_, vars) => { qc.invalidateQueries({ queryKey: ['album', vars.albumId] }) },
  })
}

export const useCreateAnnouncement = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { title: string; body: string; author?: string; pinned?: boolean }) => api.post('/announcements', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['announcements'] }) },
  })
}

export const useUpdateAnnouncement = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Record<string, unknown>) => api.patch(`/announcements/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['announcements'] }) },
  })
}

export const useDeleteAnnouncement = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/announcements/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['announcements'] }) },
  })
}

export const useUpdateSettings = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { family_name?: string; code_prefix?: string }) => api.patch('/settings', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['settings'] }) },
  })
}

export const useRegenerateCodes = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/settings/regenerate-codes'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['members'] }) },
  })
}
