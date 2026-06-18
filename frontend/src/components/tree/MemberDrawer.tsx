import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '@/store/ui'
import { useAuthStore } from '@/store/auth'
import { useMembers, useEvents, useUpdateMember, useDeleteMember, useUploadMemberPhoto } from '@/lib/queries'
import { ringColor, initials as getInitials } from '@/lib/tokens'

const inputCls = "w-full bg-input border border-border-primary rounded-[8px] px-[12px] py-[9px] text-[13px] text-text-primary font-body outline-none focus:border-gold/50"
const labelCls = "block text-[10.5px] tracking-[1px] uppercase text-text-secondary mb-[6px]"

export default function MemberDrawer() {
  const drawerId = useUIStore(s => s.drawerId)
  const closeDrawer = useUIStore(s => s.closeDrawer)
  const isAdmin = useAuthStore(s => s.isAdmin)
  const { data: members } = useMembers()
  const { data: events } = useEvents()
  const updateMember = useUpdateMember()
  const deleteMember = useDeleteMember()
  const uploadPhoto = useUploadMemberPhoto()
  const photoRef = useRef<HTMLInputElement>(null)

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<Record<string, unknown>>({})

  const m = members?.find(x => x.id === drawerId)

  useEffect(() => {
    if (m && editing) {
      setForm({
        name: m.name, gender: m.gender, generation: m.generation,
        born: m.born ?? '', died: m.died ?? '', deceased: m.deceased,
        spouse_id: m.spouse_id ?? '', parent_ids: m.parent_ids,
      })
    }
  }, [editing, m?.id])

  useEffect(() => { setEditing(false) }, [drawerId])

  if (!m) return null

  const ring = ringColor(m.gender, m.deceased)
  const ini = getInitials(m.name)
  const spouseName = m.spouse_id ? members?.find(x => x.id === m.spouse_id)?.name ?? '\u2014' : '\u2014'
  const parentNames = m.parent_ids.map(pid => members?.find(x => x.id === pid)?.name).filter(Boolean)
  const childrenNames = m.children_ids.map(cid => members?.find(x => x.id === cid)?.name).filter(Boolean)
  const age = m.born != null ? (m.died ?? new Date().getFullYear()) - m.born : null
  const tier = m.deceased ? '\u2014' : age == null ? '\u2014' : age < 5 ? 'Free' : age < 13 ? 'Half' : 'Full'

  const handleSave = () => {
    const payload: Record<string, unknown> = { id: m.id }
    if (form.name !== m.name) payload.name = form.name
    if (form.gender !== m.gender) payload.gender = form.gender
    if (Number(form.generation) !== m.generation) payload.generation = Number(form.generation)
    const formBorn = form.born === '' ? null : Number(form.born)
    if (formBorn !== m.born) payload.born = formBorn
    if (form.deceased !== m.deceased) payload.deceased = form.deceased
    if (form.deceased && form.died) payload.died = Number(form.died)
    if (!form.deceased) payload.died = null
    const newSpouse = form.spouse_id === '' ? null : Number(form.spouse_id)
    if (newSpouse !== m.spouse_id) payload.spouse_id = newSpouse
    payload.parent_ids = form.parent_ids
    updateMember.mutate(payload as { id: number }, { onSuccess: () => setEditing(false) })
  }

  const handleDelete = () => {
    if (confirm(`Remove ${m.name} from the family tree?`)) {
      deleteMember.mutate(m.id, { onSuccess: closeDrawer })
    }
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    uploadPhoto.mutate({ memberId: m.id, file })
    e.target.value = ''
  }

  const otherMembers = members?.filter(x => x.id !== m.id) ?? []

  return (
    <AnimatePresence>
      {drawerId && (
        <>
          <div onClick={closeDrawer} className="fixed inset-0 z-40 backdrop-blur-[2px]" style={{ background: 'var(--overlay-bg)' }} />
          <motion.div
            data-testid="member-drawer"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="fixed top-0 right-0 h-screen w-[392px] max-w-[92vw] border-l border-border-secondary z-[41] flex flex-col"
            style={{ background: 'var(--drawer-bg)', boxShadow: 'var(--card-shadow)' }}
          >
            <div className="h-[128px] flex-none bg-gradient-to-b from-elevated to-transparent relative border-b border-border-secondary">
              <button data-testid="drawer-close" onClick={closeDrawer} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/30 border border-border-tertiary text-text-secondary cursor-pointer text-[16px]">{'\u00D7'}</button>
            </div>
            <div className="px-[26px] -mt-[46px] relative z-[3]">
              <div className="flex items-end gap-4">
                <div className="relative group">
                  <div className="w-[88px] h-[88px] flex-none rounded-full p-[3px]" style={{ background: m.deceased ? 'var(--deceased)' : `linear-gradient(140deg, ${ring}, ${ring}55)`, boxShadow: 'var(--card-shadow)' }}>
                    <div className="w-[82px] h-[82px] rounded-full overflow-hidden border-2 border-border-primary flex items-center justify-center" style={{ background: 'var(--node-inner)' }}>
                      {m.photo_url ? (
                        <img src={m.photo_url} alt={m.name} className="w-full h-full object-cover" style={{ filter: m.deceased ? 'grayscale(1) opacity(.8)' : 'none' }} />
                      ) : (
                        <span className="font-heading text-[28px] text-gold-light" style={{ filter: m.deceased ? 'grayscale(1) opacity(.8)' : 'none' }}>{ini}</span>
                      )}
                    </div>
                  </div>
                  {isAdmin && (
                    <button onClick={() => photoRef.current?.click()} className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-body cursor-pointer border-none">{m.photo_url ? 'Change' : 'Upload'}</button>
                  )}
                  <input ref={photoRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </div>
                <div className="pb-[6px]">
                  <h2 className="font-heading text-[23px] font-semibold leading-[1.1]">{m.name}</h2>
                  <div className="text-[12px] text-gold tracking-[.5px] mt-1">{m.code}</div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-auto px-[26px] pt-4 pb-[26px]">
              {editing ? (
                <div className="space-y-4 mt-2">
                  <div>
                    <label className={labelCls}>Name</label>
                    <input value={form.name as string} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputCls} />
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className={labelCls}>Gender</label>
                      <div className="flex gap-2">
                        {['M', 'F'].map(g => (
                          <button key={g} type="button" onClick={() => setForm(f => ({ ...f, gender: g }))} className="flex-1 py-[8px] rounded-[8px] border text-[12px] font-body cursor-pointer" style={{ background: form.gender === g ? 'rgba(200,169,81,.14)' : '#141722', borderColor: form.gender === g ? '#C8A951' : '#1F2433', color: form.gender === g ? '#E8D48B' : '#9398A6' }}>{g === 'M' ? 'Male' : 'Female'}</button>
                        ))}
                      </div>
                    </div>
                    <div className="w-[70px]">
                      <label className={labelCls}>Gen</label>
                      <input type="number" value={form.generation as number} onChange={e => setForm(f => ({ ...f, generation: +e.target.value }))} className={inputCls} />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className={labelCls}>Born</label>
                      <input type="number" value={form.born as string | number} onChange={e => setForm(f => ({ ...f, born: e.target.value === '' ? '' : +e.target.value }))} placeholder="Optional" className={inputCls} />
                    </div>
                    <label className="flex items-center gap-2 self-end pb-[9px] cursor-pointer">
                      <input type="checkbox" checked={form.deceased as boolean} onChange={e => setForm(f => ({ ...f, deceased: e.target.checked }))} className="accent-gold" />
                      <span className="text-[12px] text-text-secondary">Deceased</span>
                    </label>
                    {(form.deceased as boolean) && (
                      <div className="w-[80px]">
                        <label className={labelCls}>Died</label>
                        <input type="number" value={form.died as number} onChange={e => setForm(f => ({ ...f, died: +e.target.value }))} className={inputCls} />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>Spouse</label>
                    <select value={String(form.spouse_id ?? '')} onChange={e => setForm(f => ({ ...f, spouse_id: e.target.value === '' ? '' : Number(e.target.value) }))} className={inputCls + " cursor-pointer"}>
                      <option value="">None</option>
                      {otherMembers.map(om => (
                        <option key={om.id} value={om.id}>{om.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Parents</label>
                    <div className="space-y-2">
                      {(form.parent_ids as number[]).map((pid, i) => (
                        <div key={i} className="flex gap-2">
                          <select value={pid} onChange={e => {
                            const ids = [...(form.parent_ids as number[])]
                            ids[i] = Number(e.target.value)
                            setForm(f => ({ ...f, parent_ids: ids }))
                          }} className={inputCls + " flex-1 cursor-pointer"}>
                            {otherMembers.map(om => (
                              <option key={om.id} value={om.id}>{om.name}</option>
                            ))}
                          </select>
                          <button type="button" onClick={() => {
                            const ids = (form.parent_ids as number[]).filter((_, j) => j !== i)
                            setForm(f => ({ ...f, parent_ids: ids }))
                          }} className="bg-transparent border border-error/40 text-error rounded-[8px] w-[34px] cursor-pointer text-[14px] font-body">{'\u2715'}</button>
                        </div>
                      ))}
                      {(form.parent_ids as number[]).length < 2 && (
                        <button type="button" onClick={() => {
                          const available = otherMembers.find(om => !(form.parent_ids as number[]).includes(om.id))
                          if (available) setForm(f => ({ ...f, parent_ids: [...(f.parent_ids as number[]), available.id] }))
                        }} className="text-[12px] text-gold cursor-pointer bg-transparent border border-gold/30 rounded-[8px] py-[6px] px-[12px] font-body">+ Add parent</button>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-[10px] pt-2">
                    <button onClick={handleSave} disabled={updateMember.isPending} className="flex-1 bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[10px] text-[13px] font-semibold cursor-pointer font-body disabled:opacity-50">Save</button>
                    <button onClick={() => setEditing(false)} className="bg-transparent border border-border-primary text-text-secondary rounded-[9px] py-[10px] px-4 text-[13px] cursor-pointer font-body">Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <span className="text-[11.5px] py-[5px] px-[11px] rounded-[20px] border" style={{
                      background: m.gender === 'F' ? 'rgba(199,123,139,.12)' : 'rgba(91,143,177,.12)',
                      color: m.gender === 'F' ? '#C77B8B' : '#5B8FB1',
                      borderColor: m.gender === 'F' ? 'rgba(199,123,139,.3)' : 'rgba(91,143,177,.3)',
                    }}>{m.gender === 'F' ? 'Female' : 'Male'}</span>
                    <span className="text-[11.5px] py-[5px] px-[11px] rounded-[20px] bg-gold/10 text-gold border border-gold/25">Generation {m.generation}</span>
                    <span className="text-[11.5px] py-[5px] px-[11px] rounded-[20px] border" style={{
                      background: m.deceased ? 'rgba(138,143,158,.1)' : 'rgba(91,185,140,.12)',
                      color: m.deceased ? '#8A8F9E' : '#5BB98C',
                      borderColor: m.deceased ? 'rgba(138,143,158,.25)' : 'rgba(91,185,140,.3)',
                    }}>{m.deceased ? 'Deceased' : 'Living'}</span>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-px bg-border-secondary border border-border-secondary rounded-[11px] overflow-hidden">
                    <div className="bg-surface p-[14px_16px]"><div className="text-[10.5px] tracking-[1.5px] uppercase text-text-secondary">Born</div><div className="text-[15px] mt-[5px]">{m.born ?? '\u2014'}</div></div>
                    <div className="bg-surface p-[14px_16px]"><div className="text-[10.5px] tracking-[1.5px] uppercase text-text-secondary">{m.deceased ? 'Died' : 'Age'}</div><div className="text-[15px] mt-[5px]">{m.deceased ? (m.died ?? '\u2014') : (age ?? '\u2014')}</div></div>
                    <div className="bg-surface p-[14px_16px]"><div className="text-[10.5px] tracking-[1.5px] uppercase text-text-secondary">Billing tier</div><div className="text-[15px] mt-[5px] text-gold-light">{tier}</div></div>
                    <div className="bg-surface p-[14px_16px]"><div className="text-[10.5px] tracking-[1.5px] uppercase text-text-secondary">Spouse</div><div className="text-[15px] mt-[5px]">{spouseName}</div></div>
                  </div>

                  {parentNames.length > 0 && (
                    <div className="mt-5">
                      <div className="text-[10.5px] tracking-[1.5px] uppercase text-text-secondary mb-2">Parents</div>
                      <div className="flex gap-2 flex-wrap">
                        {parentNames.map((n, i) => (
                          <span key={i} className="text-[12.5px] py-[5px] px-[11px] rounded-[20px] bg-surface border border-border-primary text-text-primary">{n}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {childrenNames.length > 0 && (
                    <div className="mt-4">
                      <div className="text-[10.5px] tracking-[1.5px] uppercase text-text-secondary mb-2">Children</div>
                      <div className="flex gap-2 flex-wrap">
                        {childrenNames.map((n, i) => (
                          <span key={i} className="text-[12.5px] py-[5px] px-[11px] rounded-[20px] bg-surface border border-border-primary text-text-primary">{n}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-6">
                    <div className="text-[10.5px] tracking-[1.5px] uppercase text-text-secondary mb-3">Event attendance</div>
                    {events?.map(ev => {
                      const here = ev.attendance.some(a => a.member_id === m.id && a.present)
                      return (
                        <div key={ev.id} className="flex items-center justify-between py-[11px] border-b border-sidebar-border">
                          <span className="text-[14px]">{ev.name}</span>
                          <span className="text-[12px] py-[3px] px-[10px] rounded-[14px]" style={{
                            background: here ? 'rgba(91,185,140,.12)' : 'rgba(138,143,158,.1)',
                            color: here ? '#5BB98C' : '#8A8F9E',
                          }}>{here ? 'Present' : 'Absent'}</span>
                        </div>
                      )
                    })}
                  </div>

                  {isAdmin && (
                    <div className="flex gap-[10px] mt-[26px]">
                      <button data-testid="drawer-edit" onClick={() => setEditing(true)} className="flex-1 bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-3 text-[13.5px] font-semibold cursor-pointer font-body">Edit member</button>
                      <button data-testid="drawer-delete" onClick={handleDelete} className="bg-transparent border border-[#4A2A2E] text-error rounded-[9px] py-3 px-4 text-[13.5px] cursor-pointer font-body">Delete</button>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
