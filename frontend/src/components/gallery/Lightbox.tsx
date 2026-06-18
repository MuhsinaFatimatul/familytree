import { initials } from '@/lib/tokens'
import type { Photo, Member } from '@/types'

interface Props {
  photo: Photo
  members: Member[]
  onClose: () => void
}

export default function Lightbox({ photo, members, onClose }: Props) {
  const tagged = members.filter(m => photo.tag_member_ids.includes(m.id))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/80" />
      <div className="relative max-w-[90vw] max-h-[90vh] flex flex-col items-center animate-fadeUp" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-[-40px] right-0 bg-transparent border-none text-text-secondary text-[28px] cursor-pointer z-10">{'\u00D7'}</button>
        <div className="relative rounded-[14px] overflow-hidden bg-surface border border-border-primary">
          {photo.url ? (
            <img src={photo.url} alt={photo.caption ?? ''} className="max-w-[80vw] max-h-[70vh] object-contain" />
          ) : (
            <div className="w-[600px] h-[400px] flex items-center justify-center" style={{ background: 'repeating-linear-gradient(135deg,#181C2A,#181C2A 12px,#14171F 12px,#14171F 24px)' }}>
              {photo.kind === 'video' && <div className="w-[60px] h-[60px] rounded-full bg-gold/90 flex items-center justify-center text-bg text-[24px">{'\u25B6'}</div>}
            </div>
          )}
        </div>
        {(photo.caption || tagged.length > 0) && (
          <div className="mt-4 bg-surface border border-border-primary rounded-[12px] p-[14px_20px] max-w-[600px] w-full">
            {photo.caption && <div className="text-[15px] text-text-primary font-medium mb-2">{photo.caption}</div>}
            {tagged.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] tracking-[1px] uppercase text-text-secondary">Tagged:</span>
                {tagged.map(m => (
                  <span key={m.id} className="inline-flex items-center gap-[6px] bg-input border border-border-primary rounded-full py-[4px] px-[10px] text-[12px] text-text-primary">
                    <span className="w-[20px] h-[20px] rounded-full bg-elevated flex items-center justify-center text-[9px] text-gold-light font-heading">{initials(m.name)}</span>
                    {m.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
