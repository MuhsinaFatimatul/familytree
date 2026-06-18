import { useState } from 'react'
import { useEvents, useEventBilling, useUpdateAttendance, useMembers } from '@/lib/queries'
import { useAuthStore } from '@/store/auth'
import { fmt, initials, ringColor } from '@/lib/tokens'
import AddFunctionModal from '@/components/functions/AddFunctionModal'

export default function Functions() {
  const { data: events = [] } = useEvents()
  const { data: members = [] } = useMembers()
  const isAdmin = useAuthStore(s => s.isAdmin)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [tab, setTab] = useState<'attendance' | 'billing' | 'media'>('attendance')
  const [showModal, setShowModal] = useState(false)
  const updateAtt = useUpdateAttendance()

  const curEv = events.find(e => e.id === selectedId) ?? events[0]
  const { data: billing } = useEventBilling(curEv?.id ?? null)

  const livingMembers = members.filter(m => !m.deceased)
  const presentSet = new Set(curEv?.attendance.filter(a => a.present).map(a => a.member_id) ?? [])

  const toggleAttendance = (memberId: number) => {
    if (!isAdmin || !curEv) return
    updateAtt.mutate({ eventId: curEv.id, updates: { [memberId]: !presentSet.has(memberId) } })
  }

  return (
    <div className="flex h-full">
      <div className="w-[336px] flex-none border-r border-sidebar-border flex flex-col overflow-hidden">
        <div className="p-[24px_26px_18px] border-b border-sidebar-border flex items-center justify-between">
          <div>
            <h1 className="font-heading text-[25px] font-semibold">Functions</h1>
            <p className="text-[12.5px] text-text-secondary mt-1">{events.length} family events</p>
          </div>
          {isAdmin && <button data-testid="add-event" onClick={() => setShowModal(true)} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-lg w-[34px] h-[34px] text-[19px] cursor-pointer">+</button>}
        </div>
        <div className="flex-1 overflow-auto p-[14px]">
          {events.map(ev => {
            const past = ev.date_display.includes('2025')
            const attCount = ev.attendance.filter(a => a.present).length
            return (
              <button key={ev.id} data-testid={`event-card-${ev.id}`} onClick={() => setSelectedId(ev.id)} className="block w-full text-left cursor-pointer mb-[11px] rounded-[13px] p-[16px_17px] font-body border bg-surface relative overflow-hidden" style={{ borderColor: ev.id === curEv?.id ? '#C8A951' : '#1F2433' }}>
                <div className="flex items-center justify-between mb-[9px]">
                  <span className="text-[11px] py-[3px] px-[9px] rounded-[13px]" style={{ background: past ? 'rgba(138,143,158,.1)' : 'rgba(91,185,140,.12)', color: past ? '#8A8F9E' : '#5BB98C' }}>{past ? 'Past' : 'Upcoming'}</span>
                  <span className="text-[11.5px] text-text-muted">{ev.date_display}</span>
                </div>
                <div className="font-heading text-[18px] font-semibold text-text-primary mb-1">{ev.name}</div>
                <div className="text-[12.5px] text-text-secondary">{ev.location}</div>
                <div className="flex gap-4 mt-[13px] text-[12px] text-[#9398A6]">
                  <span>{attCount} attending</span><span>{ev.media_count} media</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {curEv && (
          <>
            <header className="flex-none p-[24px_34px_0]">
              <h2 className="font-heading text-[27px] font-semibold">{curEv.name}</h2>
              <p className="text-[13.5px] text-text-secondary mt-[6px]">{curEv.date_display} {'\u00B7'} {curEv.location} {'\u00B7'} budget {fmt(curEv.cost)}</p>
              <div className="flex gap-[6px] mt-5 border-b border-sidebar-border">
                {(['attendance', 'billing', 'media'] as const).map(t => (
                  <button key={t} data-testid={`event-tab-${t}`} onClick={() => setTab(t)} className="bg-transparent border-none cursor-pointer font-body text-[14px] font-medium py-[11px] px-4 relative" style={{ color: tab === t ? '#E8D48B' : '#8A8F9E' }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
                ))}
              </div>
            </header>
            <div className="flex-1 overflow-auto p-[24px_34px]">
              {tab === 'attendance' && (
                <>
                  <div className="flex items-center justify-between mb-[18px]">
                    <div className="text-[13.5px] text-[#9398A6]"><span className="text-gold-light font-semibold text-[16px]">{presentSet.size}</span> of {livingMembers.length} present</div>
                    {!isAdmin && <div className="text-[12px] text-text-muted">Sign in to edit attendance</div>}
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(248px,1fr))] gap-[11px]">
                    {livingMembers.map(m => {
                      const pres = presentSet.has(m.id)
                      const age = m.born != null ? new Date().getFullYear() - m.born : null
                      const tier = age == null ? 'Full' : age < 5 ? 'Free' : age < 13 ? 'Half' : 'Full'
                      return (
                        <div key={m.id} className="flex items-center gap-3 bg-surface border border-border-primary rounded-[11px] p-[11px_13px]">
                          <div className="w-[38px] h-[38px] flex-none rounded-full border-[1.5px] bg-elevated flex items-center justify-center font-heading text-[13px] text-gold-light" style={{ borderColor: ringColor(m.gender, false) }}>{initials(m.name)}</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[13.5px] font-medium whitespace-nowrap overflow-hidden text-ellipsis">{m.name}</div>
                            <div className="text-[11px] text-text-muted">{tier} tier</div>
                          </div>
                          <button data-testid={`attendance-toggle-${m.id}`} onClick={() => toggleAttendance(m.id)} className="w-[46px] h-[26px] flex-none rounded-[14px] border-none relative transition-colors duration-200" style={{ background: pres ? 'linear-gradient(180deg,#E8D48B,#C8A951)' : '#2A3043', cursor: isAdmin ? 'pointer' : 'not-allowed', opacity: isAdmin ? 1 : 0.45 }}>
                            <span className="absolute top-[3px] w-5 h-5 rounded-full bg-white transition-[left] duration-200" style={{ left: pres ? '23px' : '3px', boxShadow: '0 1px 4px rgba(0,0,0,.4)' }} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
              {tab === 'billing' && billing && (
                <div className="max-w-[640px]">
                  <div className="flex gap-[14px] mb-[22px]">
                    <div className="flex-1 bg-surface border border-border-primary rounded-[13px] p-[18px_20px]">
                      <div className="text-[11px] tracking-[1.5px] uppercase text-text-secondary">Total cost</div>
                      <div className="font-heading text-[28px] text-gold-light mt-[7px]">{fmt(billing.total_cost)}</div>
                    </div>
                    <div className="flex-1 bg-surface border border-border-primary rounded-[13px] p-[18px_20px]">
                      <div className="text-[11px] tracking-[1.5px] uppercase text-text-secondary">{billing.per_share_label}</div>
                      <div className="font-heading text-[28px] mt-[7px]">{fmt(billing.per_share)}</div>
                    </div>
                  </div>
                  <div className="text-[12px] text-text-secondary mb-[14px]">{billing.mode_note} {'\u00B7'} {billing.total_shares} chargeable shares {'\u00B7'} deceased &amp; absent excluded</div>
                  {billing.rows.map((b, i) => (
                    <div key={i} className="bg-surface border border-border-primary rounded-[12px] p-[16px_18px] mb-[11px] flex items-center gap-[18px]">
                      <div className="w-[5px] h-[42px] rounded-[3px]" style={{ background: b.bar_color }} />
                      <div className="flex-1">
                        <div className="text-[15px] font-semibold">{b.tier} <span className="text-text-muted font-normal text-[13px]">{'\u00B7'} {b.note}</span></div>
                        <div className="text-[12.5px] text-text-secondary mt-[3px]">{b.count} members {'\u00D7'} {fmt(b.each)}</div>
                      </div>
                      <div className="text-right"><div className="font-heading text-[20px] text-text-primary">{fmt(b.total)}</div></div>
                    </div>
                  ))}
                  <div className="flex gap-[10px] mt-[18px]">
                    <button data-testid="export-pdf" className="flex-1 bg-surface border border-border-tertiary text-text-primary rounded-[9px] py-3 text-[13.5px] font-medium cursor-pointer font-body">Export PDF</button>
                    <button data-testid="export-whatsapp" className="flex-1 bg-living/10 border border-living/30 text-living rounded-[9px] py-3 text-[13.5px] font-medium cursor-pointer font-body">Share to WhatsApp</button>
                  </div>
                </div>
              )}
              {tab === 'media' && (
                <>
                  <div className="flex items-center justify-between mb-[18px]">
                    <div className="text-[13.5px] text-[#9398A6]">{curEv.photo_count} photos {'\u00B7'} {curEv.video_count} videos</div>
                    {isAdmin && <button data-testid="upload-media" className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-lg py-[9px] px-[15px] text-[13px] font-semibold cursor-pointer font-body">+ Upload</button>}
                  </div>
                  <div className="columns-4 gap-3">
                    {Array.from({ length: curEv.media_count }).map((_, i) => (
                      <div key={i} className="break-inside-avoid mb-3 rounded-[11px] overflow-hidden border border-border-primary flex items-center justify-center relative" style={{ background: 'repeating-linear-gradient(135deg,#161A28,#161A28 11px,#13161F 11px,#13161F 22px)', height: 120 + ((i * 47) % 90) }}>
                        {i < curEv.video_count && <div className="w-[42px] h-[42px] rounded-full bg-gold/90 flex items-center justify-center text-bg text-[16px]">{'\u25B6'}</div>}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
      {showModal && <AddFunctionModal onClose={() => setShowModal(false)} />}
    </div>
  )
}
