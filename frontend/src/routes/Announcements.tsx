import { useState } from 'react'
import { useAnnouncements, useCreateAnnouncement, useDeleteAnnouncement, useUpdateAnnouncement } from '@/lib/queries'
import { useAuthStore } from '@/store/auth'

export default function Announcements() {
  const { data: announcements = [] } = useAnnouncements()
  const isAdmin = useAuthStore(s => s.isAdmin)
  const createAnnouncement = useCreateAnnouncement()
  const deleteAnnouncement = useDeleteAnnouncement()
  const updateAnnouncement = useUpdateAnnouncement()

  const [showNew, setShowNew] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [author, setAuthor] = useState('')
  const [pinned, setPinned] = useState(false)

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !body.trim()) return
    createAnnouncement.mutate({ title: title.trim(), body: body.trim(), author: author.trim() || undefined, pinned }, {
      onSuccess: () => { setShowNew(false); setTitle(''); setBody(''); setAuthor(''); setPinned(false) },
    })
  }

  const sorted = [...announcements].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  return (
    <div className="flex flex-col h-full">
      <header className="flex-none p-[24px_34px] border-b border-sidebar-border flex items-end justify-between">
        <div>
          <h1 className="font-heading text-[30px] font-semibold">Announcements</h1>
          <p className="text-[13.5px] text-text-secondary mt-[7px]">Family updates, reminders &amp; pinned notices</p>
        </div>
        {isAdmin && (
          <button data-testid="add-announcement" onClick={() => setShowNew(true)} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-semibold cursor-pointer font-body">+ New post</button>
        )}
      </header>
      <div className="flex-1 overflow-auto p-[26px_34px]">
        <div className="max-w-[720px] space-y-4">
          {sorted.map(a => (
            <div key={a.id} data-testid={`announcement-${a.id}`} className="bg-surface border border-border-primary rounded-[14px] p-[22px_26px] relative">
              {a.pinned && (
                <span className="absolute top-[18px] right-[18px] text-[10px] tracking-[1px] uppercase text-gold bg-gold/10 border border-gold/30 rounded-[12px] py-[3px] px-[10px]">Pinned</span>
              )}
              <h3 className="font-heading text-[18px] font-semibold text-text-primary pr-[80px]">{a.title}</h3>
              <p className="text-[13.5px] text-text-secondary mt-[10px] leading-[1.65] whitespace-pre-wrap">{a.body}</p>
              <div className="flex items-center gap-3 mt-[14px]">
                {a.author && <span className="text-[12px] text-gold-light">{a.author}</span>}
                <span className="text-[11px] text-text-muted">{a.created_at?.slice(0, 10)}</span>
                {isAdmin && (
                  <div className="ml-auto flex gap-2">
                    <button data-testid={`pin-announcement-${a.id}`} onClick={() => updateAnnouncement.mutate({ id: a.id, pinned: !a.pinned })} className="bg-transparent border border-border-primary text-text-secondary text-[11px] rounded-[7px] py-[5px] px-[10px] cursor-pointer font-body">{a.pinned ? 'Unpin' : 'Pin'}</button>
                    <button data-testid={`delete-announcement-${a.id}`} onClick={() => deleteAnnouncement.mutate(a.id)} className="bg-transparent border border-error/40 text-error text-[11px] rounded-[7px] py-[5px] px-[10px] cursor-pointer font-body">Delete</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {sorted.length === 0 && (
            <div className="text-center py-16 text-text-muted text-[15px]">No announcements yet</div>
          )}
        </div>
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowNew(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <form onSubmit={handleCreate} onClick={e => e.stopPropagation()} className="relative bg-elevated border border-border-primary rounded-[18px] w-[480px] p-[30px] animate-fadeUp">
            <h2 className="font-heading text-[22px] font-semibold text-text-primary mb-6">New Announcement</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Title</label>
                <input data-testid="announcement-title" value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50" />
              </div>
              <div>
                <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Body</label>
                <textarea data-testid="announcement-body" value={body} onChange={e => setBody(e.target.value)} rows={5} className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50 resize-none" />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Author</label>
                  <input value={author} onChange={e => setAuthor(e.target.value)} className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50" placeholder="Optional" />
                </div>
                <label className="flex items-center gap-2 cursor-pointer self-end pb-[11px]">
                  <input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)} className="accent-gold" />
                  <span className="text-[13px] text-text-secondary">Pin</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-7">
              <button type="button" onClick={() => setShowNew(false)} className="bg-transparent border border-border-primary text-text-secondary rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-body cursor-pointer">Cancel</button>
              <button data-testid="announcement-submit" type="submit" disabled={!title.trim() || !body.trim()} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-semibold cursor-pointer font-body disabled:opacity-50">Post</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
