import { useState } from 'react'
import { useCreateAlbum } from '@/lib/queries'

interface Props { onClose: () => void }

const TYPES = ['Wedding', 'Holiday', 'Gathering', 'Other']

export default function NewAlbumModal({ onClose }: Props) {
  const [name, setName] = useState('')
  const [type, setType] = useState('Gathering')
  const [dateDisplay, setDateDisplay] = useState('')
  const createAlbum = useCreateAlbum()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    createAlbum.mutate({ name: name.trim(), type, date_display: dateDisplay || undefined }, {
      onSuccess: () => onClose(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <form onSubmit={handleSubmit} onClick={e => e.stopPropagation()} className="relative bg-elevated border border-border-primary rounded-[18px] w-[420px] p-[30px] animate-fadeUp">
        <h2 className="font-heading text-[22px] font-semibold text-text-primary mb-6">New Album</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Album name</label>
            <input data-testid="new-album-name" value={name} onChange={e => setName(e.target.value)} className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50" placeholder="e.g. Eid 2025" />
          </div>
          <div>
            <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Type</label>
            <div className="flex gap-[9px]">
              {TYPES.map(t => (
                <button key={t} type="button" onClick={() => setType(t)} className="flex-1 cursor-pointer font-body text-[13px] py-[9px] rounded-[9px] border transition-colors" style={{ background: type === t ? 'rgba(200,169,81,.14)' : '#141722', borderColor: type === t ? '#C8A951' : '#1F2433', color: type === t ? '#E8D48B' : '#9398A6' }}>{t}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Date label</label>
            <input value={dateDisplay} onChange={e => setDateDisplay(e.target.value)} className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50" placeholder="e.g. June 2025" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-7">
          <button type="button" onClick={onClose} className="bg-transparent border border-border-primary text-text-secondary rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-body cursor-pointer">Cancel</button>
          <button data-testid="new-album-submit" type="submit" disabled={!name.trim()} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-semibold cursor-pointer font-body disabled:opacity-50">Create album</button>
        </div>
      </form>
    </div>
  )
}
