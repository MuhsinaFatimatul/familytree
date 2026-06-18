import { useState } from 'react'
import { useAlbums, useAlbum, useUploadPhoto, useCreateAlbum } from '@/lib/queries'
import { useAuthStore } from '@/store/auth'
import { useMembers } from '@/lib/queries'
import { initials, ringColor } from '@/lib/tokens'
import NewAlbumModal from '@/components/gallery/NewAlbumModal'
import Lightbox from '@/components/gallery/Lightbox'
import type { Photo } from '@/types'

const typeColor = (t: string) => t === 'Wedding' ? '#C77B8B' : t === 'Holiday' ? '#5BB98C' : t === 'Gathering' ? '#C8A951' : '#8A8F9E'

export default function Gallery() {
  const { data: albums = [] } = useAlbums()
  const isAdmin = useAuthStore(s => s.isAdmin)
  const [currentAlbumId, setCurrentAlbumId] = useState<number | null>(null)
  const [showNewAlbum, setShowNewAlbum] = useState(false)
  const [error, setError] = useState('')
  const [lightboxPhoto, setLightboxPhoto] = useState<Photo | null>(null)
  const { data: albumDetail } = useAlbum(currentAlbumId)
  const { data: members = [] } = useMembers()
  const uploadPhoto = useUploadPhoto()

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !currentAlbumId) return
    if (file.size > 5 * 1024 * 1024) {
      setError(`"${file.name}" is ${(file.size / 1048576).toFixed(1)} MB. Photos must be 5 MB or smaller.`)
      return
    }
    setError('')
    uploadPhoto.mutate({ albumId: currentAlbumId, file })
    e.target.value = ''
  }

  if (currentAlbumId && albumDetail) {
    return (
      <div className="flex flex-col h-full">
        <header className="flex-none p-[24px_34px] border-b border-sidebar-border flex items-end justify-between gap-5">
          <div className="min-w-0">
            <button data-testid="album-back" onClick={() => { setCurrentAlbumId(null); setError('') }} className="bg-transparent border-none text-text-secondary cursor-pointer text-[13px] font-body p-0 pb-[9px]">{'\u2190'} All albums</button>
            <div className="flex items-center gap-[11px]">
              <h1 className="font-heading text-[28px] font-semibold leading-none">{albumDetail.name}</h1>
              <span className="text-[10.5px] tracking-[1px] uppercase py-1 px-[11px] rounded-[13px] border" style={{ color: typeColor(albumDetail.type), borderColor: typeColor(albumDetail.type) }}>{albumDetail.type}</span>
            </div>
            <p className="text-[13px] text-text-secondary mt-[7px]">{albumDetail.date_display} {'\u00B7'} {albumDetail.photos?.length ?? 0} items {'\u00B7'} anyone can add</p>
          </div>
          <label className="flex-none bg-gradient-to-b from-gold-light to-gold text-bg rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-semibold cursor-pointer font-body inline-block">
            + Add photo
            <input data-testid="gallery-upload" type="file" accept="image/*" onChange={handleUpload} className="absolute w-px h-px opacity-0 pointer-events-none" />
          </label>
        </header>
        <div className="flex-1 overflow-auto p-[24px_34px]">
          {error && (
            <div data-testid="gallery-error" className="flex items-center gap-[11px] bg-error/10 border border-error/40 rounded-[11px] p-[13px_18px] mb-5">
              <span className="w-[9px] h-[9px] rotate-45 bg-error flex-none" />
              <span className="text-[13.5px] text-[#E5A5A5] flex-1">{error}</span>
              <button onClick={() => setError('')} className="bg-transparent border-none text-error cursor-pointer text-[16px]">{'\u00D7'}</button>
            </div>
          )}
          <div className="columns-4 gap-[14px]">
            {albumDetail.photos?.map(p => (
              <button key={p.id} data-testid={`gallery-item-${p.id}`} onClick={() => setLightboxPhoto(p)} className="block w-full break-inside-avoid mb-[14px] p-0 border border-border-primary rounded-[13px] overflow-hidden cursor-pointer bg-surface relative text-left">
                <div className="flex items-center justify-center relative" style={{ background: 'repeating-linear-gradient(135deg,#181C2A,#181C2A 12px,#14171F 12px,#14171F 24px)', height: 180 + (p.id * 37 % 80) }}>
                  {p.kind === 'video' && <div className="w-[46px] h-[46px] rounded-full bg-gold/90 flex items-center justify-center text-bg text-[17px]">{'\u25B6'}</div>}
                  {p.url && <img src={p.url} alt={p.caption ?? ''} className="w-full h-full object-cover absolute inset-0" />}
                  <span className="absolute top-[10px] right-[10px] text-[10.5px] bg-bg/70 text-gold rounded-[12px] py-[3px] px-[9px]">{p.tag_member_ids.length} tagged</span>
                </div>
                <div className="p-[12px_14px] text-left"><div className="text-[13.5px] text-text-primary font-medium">{p.caption}</div></div>
              </button>
            ))}
          </div>
        </div>
        {lightboxPhoto && <Lightbox photo={lightboxPhoto} members={members} onClose={() => setLightboxPhoto(null)} />}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <header className="flex-none p-[24px_34px] border-b border-sidebar-border flex items-end justify-between">
        <div>
          <h1 className="font-heading text-[30px] font-semibold">Gallery</h1>
          <p className="text-[13.5px] text-text-secondary mt-[7px]">Albums of weddings, gatherings &amp; everyday moments</p>
        </div>
        {isAdmin ? (
          <button data-testid="add-album" onClick={() => setShowNewAlbum(true)} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-semibold cursor-pointer font-body">+ New album</button>
        ) : (
          <span className="text-[12px] text-text-muted">Open an album to add your photos</span>
        )}
      </header>
      <div className="flex-1 overflow-auto p-[26px_34px]">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(248px,1fr))] gap-5">
          {albums.map(al => (
            <button key={al.id} data-testid={`album-card-${al.id}`} onClick={() => setCurrentAlbumId(al.id)} className="block text-left p-0 border border-border-primary rounded-[14px] overflow-hidden cursor-pointer bg-surface font-body">
              <div className="h-[160px] relative flex items-end p-[14px]" style={{ background: 'repeating-linear-gradient(135deg,#1A1E2C,#1A1E2C 14px,#15192499 14px,#15192499 28px)' }}>
                <span className="text-[10.5px] tracking-[1px] uppercase py-1 px-[11px] rounded-[13px] bg-bg/60 border" style={{ color: typeColor(al.type), borderColor: typeColor(al.type) }}>{al.type}</span>
                <span className="absolute top-[14px] right-[14px] text-[11px] text-text-secondary bg-bg/60 rounded-[12px] py-[3px] px-[10px]">{al.photo_count} items</span>
              </div>
              <div className="p-[15px_17px]">
                <div className="font-heading text-[18px] font-semibold text-text-primary leading-[1.25]">{al.name}</div>
                <div className="text-[12.5px] text-text-secondary mt-[5px]">{al.date_display}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
      {showNewAlbum && <NewAlbumModal onClose={() => setShowNewAlbum(false)} />}
    </div>
  )
}
