import { useState } from 'react'
import { useCreateEvent } from '@/lib/queries'
import { fmt } from '@/lib/tokens'

interface Band { label: string; minAge: number; share: number }
interface Item { cat: string; amt: string }
interface Sp { name: string; amt: string }

const CAT_OPTS = ['Venue', 'Food', 'Travel', 'Decor', 'Gifts', 'Music', 'Photography', 'Other']

export default function AddFunctionModal({ onClose }: { onClose: () => void }) {
  const createEvent = useCreateEvent()
  const [name, setName] = useState('')
  const [dateMode, setDateMode] = useState<'single' | 'range'>('single')
  const [date, setDate] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [loc, setLoc] = useState('')
  const [shareType, setShareType] = useState('age')
  const [bands, setBands] = useState<Band[]>([
    { label: 'Free', minAge: 0, share: 0 },
    { label: 'Half', minAge: 5, share: 0.5 },
    { label: 'Full', minAge: 13, share: 1 },
  ])
  const [items, setItems] = useState<Item[]>([{ cat: 'Venue', amt: '' }, { cat: 'Food', amt: '' }])
  const [sponsors, setSponsors] = useState<Sp[]>([])

  const total = items.reduce((a, it) => a + (Number(it.amt) || 0), 0)
  const spon = sponsors.reduce((a, it) => a + (Number(it.amt) || 0), 0)
  const net = Math.max(0, total - spon)

  const handleCreate = () => {
    const dateDisplay = dateMode === 'range'
      ? `${dateFrom || 'TBD'} \u2013 ${dateTo || 'TBD'}`
      : date || 'TBD'
    createEvent.mutate({
      name: name || 'New function', date_display: dateDisplay, location: loc,
      cost: net, share_type: shareType,
      age_bands: shareType === 'age' ? bands.map(b => ({ label: b.label, min_age: b.minAge, share: b.share })) : [],
      bill_items: items.filter(it => it.amt).map(it => ({ category: it.cat, amount: Number(it.amt) || 0 })),
      sponsors: sponsors.filter(sp => sp.amt).map(sp => ({ name: sp.name, amount: Number(sp.amt) || 0 })),
    }, { onSuccess: onClose })
  }

  return (
    <div onClick={onClose} className="fixed inset-0 bg-[rgba(6,7,11,.7)] z-[60] backdrop-blur-[4px] flex items-start justify-center pt-12 px-5 overflow-auto">
      <div data-testid="add-function-modal" onClick={e => e.stopPropagation()} className="w-[600px] max-w-full bg-[#11141F] border border-border-secondary rounded-[16px] overflow-hidden" style={{ boxShadow: '0 50px 130px rgba(0,0,0,.6)' }}>
        <div className="p-[24px_28px] border-b border-sidebar-border flex items-center justify-between">
          <div>
            <h2 className="font-heading text-[24px] font-semibold">New function</h2>
            <p className="text-[13px] text-text-secondary mt-[5px]">Create an event and set up how the bill is split</p>
          </div>
          <button data-testid="close-add-function" onClick={onClose} className="w-[34px] h-[34px] rounded-full bg-black/30 border border-border-tertiary text-text-secondary cursor-pointer text-[17px]">{'\u00D7'}</button>
        </div>
        <div className="p-[24px_28px] max-h-[62vh] overflow-auto">
          <div className="mb-2">
            <label className="block text-[10.5px] tracking-[1.2px] uppercase text-text-secondary mb-[7px]">Function name</label>
            <input data-testid="fn-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Summer Reunion 2026" className="w-full bg-input border border-border-tertiary rounded-lg p-[11px_13px] text-text-primary text-[14px] font-body outline-none" />
          </div>
          <div className="mb-4">
            <div className="flex items-center justify-between mb-[9px]">
              <label className="text-[10.5px] tracking-[1.2px] uppercase text-text-secondary">When</label>
              <div className="flex gap-[6px]">
                <button data-testid="fn-single-day" onClick={() => setDateMode('single')} className="cursor-pointer font-body text-[12px] font-medium py-[6px] px-[13px] rounded-[7px] border" style={{ background: dateMode === 'single' ? 'rgba(200,169,81,.14)' : '#0E1119', borderColor: dateMode === 'single' ? '#C8A951' : '#2A3043', color: dateMode === 'single' ? '#E8D48B' : '#9398A6' }}>Single day</button>
                <button data-testid="fn-multi-day" onClick={() => setDateMode('range')} className="cursor-pointer font-body text-[12px] font-medium py-[6px] px-[13px] rounded-[7px] border" style={{ background: dateMode === 'range' ? 'rgba(200,169,81,.14)' : '#0E1119', borderColor: dateMode === 'range' ? '#C8A951' : '#2A3043', color: dateMode === 'range' ? '#E8D48B' : '#9398A6' }}>Multiple days</button>
              </div>
            </div>
            {dateMode === 'single' ? (
              <input data-testid="fn-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full bg-input border border-border-tertiary rounded-lg p-[11px_13px] text-text-primary text-[14px] font-body outline-none" style={{ colorScheme: 'dark' }} />
            ) : (
              <div className="flex items-center gap-[10px]">
                <input data-testid="fn-date-from" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="flex-1 min-w-0 bg-input border border-border-tertiary rounded-lg p-[11px_13px] text-text-primary text-[14px] font-body outline-none" style={{ colorScheme: 'dark' }} />
                <span className="text-text-muted text-[14px]">{'\u2192'}</span>
                <input data-testid="fn-date-to" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="flex-1 min-w-0 bg-input border border-border-tertiary rounded-lg p-[11px_13px] text-text-primary text-[14px] font-body outline-none" style={{ colorScheme: 'dark' }} />
              </div>
            )}
          </div>
          <div>
            <label className="block text-[10.5px] tracking-[1.2px] uppercase text-text-secondary mb-[7px]">Location</label>
            <input data-testid="fn-loc" value={loc} onChange={e => setLoc(e.target.value)} placeholder="Venue / city" className="w-full bg-input border border-border-tertiary rounded-lg p-[11px_13px] text-text-primary text-[14px] font-body outline-none" />
          </div>

          <div className="mt-[22px]">
            <label className="block text-[10.5px] tracking-[1.2px] uppercase text-text-secondary mb-[9px]">Type of share</label>
            <div className="flex gap-[9px]">
              {[['age', 'Age-based'], ['equal', 'Equal'], ['family', 'Per family']].map(([k, l]) => (
                <button key={k} data-testid={`fn-share-${k}`} onClick={() => setShareType(k)} className="flex-1 cursor-pointer font-body text-[13px] font-medium py-[11px] rounded-lg border" style={{ background: shareType === k ? 'rgba(200,169,81,.14)' : '#0E1119', borderColor: shareType === k ? '#C8A951' : '#2A3043', color: shareType === k ? '#E8D48B' : '#9398A6' }}>{l}</button>
              ))}
            </div>
            {shareType === 'age' && (
              <div className="mt-[14px] bg-input border border-border-primary rounded-[11px] p-4">
                <div className="flex items-start justify-between gap-[10px] mb-[14px]">
                  <span className="text-[11.5px] leading-[1.5] text-[#9398A6]">Set who pays by age. Each row covers everyone <strong className="text-gold font-semibold">from</strong> that age up to the next row.</span>
                  <button data-testid="fn-add-band" onClick={() => setBands([...bands, { label: 'Tier', minAge: 18, share: 1 }])} className="bg-transparent border border-border-tertiary text-gold rounded-[7px] py-[6px] px-3 text-[12px] cursor-pointer font-body whitespace-nowrap">+ Add band</button>
                </div>
                <div className="flex flex-col gap-[10px]">
                  {bands.map((b, i) => (
                    <div key={i} className="bg-surface border border-border-secondary rounded-[10px] p-[12px_13px]">
                      <div className="grid grid-cols-[1fr_auto] gap-[10px] items-center">
                        <input value={b.label} onChange={e => { const nb = [...bands]; nb[i] = { ...b, label: e.target.value }; setBands(nb) }} className="bg-input border border-border-tertiary rounded-[7px] p-[9px_11px] text-text-primary text-[13.5px] font-medium font-body outline-none" />
                        <button onClick={() => setBands(bands.filter((_, j) => j !== i))} className="w-8 h-8 rounded-[7px] bg-transparent border border-border-tertiary text-text-secondary cursor-pointer text-[14px]">{'\u00D7'}</button>
                      </div>
                      <div className="flex items-center flex-wrap gap-2 mt-[11px] text-[13px] text-[#9398A6]">
                        <span>Ages</span>
                        <input value={b.minAge} onChange={e => { const nb = [...bands]; nb[i] = { ...b, minAge: Number(e.target.value) || 0 }; setBands(nb) }} type="number" min="0" className="w-[62px] bg-input border border-border-tertiary rounded-[7px] p-[7px_9px] text-text-primary text-[13px] font-body outline-none text-center" style={{ colorScheme: 'dark' }} />
                        <span>&amp; up {'\u00B7'} they</span>
                        <input value={Math.round(b.share * 100)} onChange={e => { const nb = [...bands]; nb[i] = { ...b, share: (Number(e.target.value) || 0) / 100 }; setBands(nb) }} type="number" min="0" max="100" step="5" className="w-[66px] bg-input border border-border-tertiary rounded-[7px] p-[7px_9px] text-gold-light text-[13px] font-body outline-none text-center" style={{ colorScheme: 'dark' }} />
                        <span>% of a full share</span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-text-muted mt-[11px]">0% = free {'\u00B7'} 50% = half price {'\u00B7'} 100% = full. Only members present at the function are charged.</p>
              </div>
            )}
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-[11px]">
              <label className="text-[10.5px] tracking-[1.2px] uppercase text-text-secondary">Bill details</label>
              <button data-testid="fn-add-item" onClick={() => setItems([...items, { cat: 'Other', amt: '' }])} className="bg-transparent border border-border-tertiary text-gold rounded-[7px] py-[5px] px-[11px] text-[12px] cursor-pointer font-body">+ Add line</button>
            </div>
            <div className="flex flex-col gap-[9px]">
              {items.map((it, i) => (
                <div key={i} className="flex gap-[9px] items-center">
                  <select value={it.cat} onChange={e => { const ni = [...items]; ni[i] = { ...it, cat: e.target.value }; setItems(ni) }} className="flex-1 bg-input border border-border-tertiary rounded-lg p-[10px_11px] text-text-primary text-[13.5px] font-body outline-none cursor-pointer">
                    {CAT_OPTS.map(c => <option key={c} value={c} className="bg-surface">{c}</option>)}
                  </select>
                  <div className="flex items-center gap-[5px] w-[140px] bg-input border border-border-tertiary rounded-lg px-[11px]">
                    <span className="text-text-muted text-[14px]">{'\u20AC'}</span>
                    <input value={it.amt} onChange={e => { const ni = [...items]; ni[i] = { ...it, amt: e.target.value }; setItems(ni) }} placeholder="0" className="w-full bg-transparent border-none py-[10px] text-text-primary text-[14px] font-body outline-none" />
                  </div>
                  <button onClick={() => setItems(items.filter((_, j) => j !== i))} className="w-[34px] h-[34px] flex-none rounded-lg bg-transparent border border-border-tertiary text-text-secondary cursor-pointer text-[15px]">{'\u00D7'}</button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-[6px]">
              <label className="text-[10.5px] tracking-[1.2px] uppercase text-text-secondary">Sponsors <span className="text-text-muted normal-case tracking-normal">{'\u2014'} deducted from the total</span></label>
              <button data-testid="fn-add-sponsor" onClick={() => setSponsors([...sponsors, { name: '', amt: '' }])} className="bg-transparent border border-border-tertiary text-gold rounded-[7px] py-[5px] px-[11px] text-[12px] cursor-pointer font-body">+ Add sponsor</button>
            </div>
            {sponsors.length > 0 && (
              <div className="flex flex-col gap-[9px] mt-2">
                {sponsors.map((sp, i) => (
                  <div key={i} className="flex gap-[9px] items-center">
                    <input value={sp.name} onChange={e => { const ns = [...sponsors]; ns[i] = { ...sp, name: e.target.value }; setSponsors(ns) }} placeholder="Sponsor name" className="flex-1 bg-input border border-border-tertiary rounded-lg p-[10px_11px] text-text-primary text-[13.5px] font-body outline-none" />
                    <div className="flex items-center gap-[5px] w-[140px] bg-input border border-border-tertiary rounded-lg px-[11px]">
                      <span className="text-text-muted text-[14px]">{'\u20AC'}</span>
                      <input value={sp.amt} onChange={e => { const ns = [...sponsors]; ns[i] = { ...sp, amt: e.target.value }; setSponsors(ns) }} placeholder="0" className="w-full bg-transparent border-none py-[10px] text-living text-[14px] font-body outline-none" />
                    </div>
                    <button onClick={() => setSponsors(sponsors.filter((_, j) => j !== i))} className="w-[34px] h-[34px] flex-none rounded-lg bg-transparent border border-border-tertiary text-text-secondary cursor-pointer text-[15px]">{'\u00D7'}</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 bg-input border border-border-primary rounded-[12px] p-[18px_20px]">
            <div className="flex justify-between text-[13.5px] text-[#9398A6] mb-[9px]"><span>Total bill</span><span className="text-text-primary">{fmt(total)}</span></div>
            <div className="flex justify-between text-[13.5px] text-[#9398A6] mb-[9px]"><span>Sponsorship</span><span className="text-living">{'\u2013'} {fmt(spon)}</span></div>
            <div className="flex justify-between items-center pt-[11px] border-t border-sidebar-border"><span className="text-[14px] text-text-primary">Net to split</span><span className="font-heading text-[23px] text-gold-light">{fmt(net)}</span></div>
          </div>
        </div>
        <div className="p-[18px_28px] border-t border-sidebar-border flex gap-[11px] justify-end">
          <button onClick={onClose} className="bg-transparent border border-border-tertiary text-[#9398A6] rounded-[9px] py-3 px-5 text-[14px] font-medium cursor-pointer font-body">Cancel</button>
          <button data-testid="create-function" onClick={handleCreate} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-3 px-[26px] text-[14px] font-semibold cursor-pointer font-body">Create function</button>
        </div>
      </div>
    </div>
  )
}
