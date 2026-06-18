import { useState } from 'react'
import { useMembers, useSettings, useUpdateSettings, useRegenerateCodes, useCreateMember, useDeleteMember } from '@/lib/queries'
import { useAuthStore } from '@/store/auth'
import { ringColor, initials } from '@/lib/tokens'

export default function Members() {
  const { data: members = [] } = useMembers()
  const { data: settings } = useSettings()
  const isAdmin = useAuthStore(s => s.isAdmin)
  const updateSettings = useUpdateSettings()
  const regenerateCodes = useRegenerateCodes()
  const createMember = useCreateMember()
  const deleteMember = useDeleteMember()

  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', gender: 'M', generation: 1, born: '' as string | number, deceased: false, parent_ids: [] as number[] })

  const filtered = members.filter(m => m.name.toLowerCase().includes(search.toLowerCase()) || m.code.toLowerCase().includes(search.toLowerCase()))
  const sorted = [...filtered].sort((a, b) => a.generation - b.generation || a.name.localeCompare(b.name))

  const living = members.filter(m => !m.deceased).length
  const generations = Math.max(...members.map(m => m.generation), 0)

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    createMember.mutate({ ...form, born: form.born === '' ? undefined : Number(form.born), generation: Number(form.generation) } as any, {
      onSuccess: () => { setShowAdd(false); setForm({ name: '', gender: 'M', generation: 1, born: '', deceased: false, parent_ids: [] }) },
    })
  }

  return (
    <div className="flex flex-col h-full">
      <header className="flex-none p-[24px_34px] border-b border-sidebar-border flex items-end justify-between">
        <div>
          <h1 className="font-heading text-[30px] font-semibold">Members</h1>
          <p className="text-[13.5px] text-text-secondary mt-[7px]">{members.length} total {'\u00B7'} {living} living {'\u00B7'} {generations} generations</p>
        </div>
        {isAdmin && (
          <button data-testid="add-member-btn" onClick={() => setShowAdd(true)} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-semibold cursor-pointer font-body">+ Add member</button>
        )}
      </header>
      <div className="flex-1 overflow-auto flex">
        <div className="flex-1 p-[24px_34px] min-w-0">
          <input data-testid="member-search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or code\u2026" className="w-full max-w-[400px] bg-input border border-border-primary rounded-[9px] px-[14px] py-[10px] text-[13.5px] text-text-primary font-body outline-none mb-5 focus:border-gold/50" />
          <div className="bg-surface border border-border-primary rounded-[13px] overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-sidebar-border">
                  <th className="p-[12px_18px] text-[10.5px] tracking-[1px] uppercase text-text-muted font-normal">Member</th>
                  <th className="p-[12px_18px] text-[10.5px] tracking-[1px] uppercase text-text-muted font-normal">Code</th>
                  <th className="p-[12px_18px] text-[10.5px] tracking-[1px] uppercase text-text-muted font-normal">Gen</th>
                  <th className="p-[12px_18px] text-[10.5px] tracking-[1px] uppercase text-text-muted font-normal">Born</th>
                  <th className="p-[12px_18px] text-[10.5px] tracking-[1px] uppercase text-text-muted font-normal">Status</th>
                  {isAdmin && <th className="p-[12px_18px] text-[10.5px] tracking-[1px] uppercase text-text-muted font-normal" />}
                </tr>
              </thead>
              <tbody>
                {sorted.map(m => (
                  <tr key={m.id} data-testid={`member-row-${m.id}`} className="border-b border-sidebar-border last:border-0 hover:bg-elevated/50">
                    <td className="p-[12px_18px]">
                      <div className="flex items-center gap-3">
                        <div className="w-[34px] h-[34px] rounded-full flex items-center justify-center font-heading text-[12px] border-2" style={{ borderColor: ringColor(m.gender, m.deceased), color: m.deceased ? 'var(--deceased)' : 'var(--gold-light)', background: 'var(--node-inner)' }}>
                          {m.photo_url ? <img src={m.photo_url} alt="" className="w-full h-full rounded-full object-cover" /> : initials(m.name)}
                        </div>
                        <span className="text-[14px] text-text-primary font-medium" style={{ color: m.deceased ? 'var(--deceased)' : undefined }}>{m.name}</span>
                      </div>
                    </td>
                    <td className="p-[12px_18px] text-[12px] text-text-muted font-mono">{m.code}</td>
                    <td className="p-[12px_18px] text-[13px] text-text-secondary">G{m.generation}</td>
                    <td className="p-[12px_18px] text-[13px] text-text-secondary">{m.born ?? '\u2014'}</td>
                    <td className="p-[12px_18px]">
                      {m.deceased ? (
                        <span className="text-[11px] text-text-muted bg-input rounded-full py-[3px] px-[9px]">Deceased</span>
                      ) : (
                        <span className="text-[11px] text-living bg-living/10 rounded-full py-[3px] px-[9px]">Living</span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="p-[12px_18px]">
                        <button data-testid={`delete-member-${m.id}`} onClick={() => { if (confirm(`Remove ${m.name}?`)) deleteMember.mutate(m.id) }} className="bg-transparent border-none text-error text-[11px] cursor-pointer font-body">{'\u2715'}</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {isAdmin && settings && (
          <div className="w-[300px] flex-none border-l border-sidebar-border p-[24px_22px]">
            <div className="text-[11px] tracking-[2px] uppercase text-text-secondary mb-[14px]">Family Settings</div>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] tracking-[1px] uppercase text-text-muted mb-[6px]">Family name</label>
                <input data-testid="settings-family-name" defaultValue={settings.family_name} onBlur={e => { if (e.target.value !== settings.family_name) updateSettings.mutate({ family_name: e.target.value }) }} className="w-full bg-input border border-border-primary rounded-[8px] px-[12px] py-[9px] text-[13px] text-text-primary font-body outline-none focus:border-gold/50" />
              </div>
              <div>
                <label className="block text-[11px] tracking-[1px] uppercase text-text-muted mb-[6px]">Code prefix</label>
                <input data-testid="settings-code-prefix" defaultValue={settings.code_prefix} onBlur={e => { if (e.target.value !== settings.code_prefix) updateSettings.mutate({ code_prefix: e.target.value }) }} className="w-full bg-input border border-border-primary rounded-[8px] px-[12px] py-[9px] text-[13px] text-text-primary font-body outline-none focus:border-gold/50" />
              </div>
              <button data-testid="regenerate-codes" onClick={() => regenerateCodes.mutate()} className="w-full bg-transparent border border-border-primary text-text-secondary rounded-[8px] py-[9px] text-[12px] cursor-pointer font-body hover:border-gold/40 hover:text-gold-light transition-colors">Regenerate all codes</button>
            </div>
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowAdd(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <form onSubmit={handleAdd} onClick={e => e.stopPropagation()} className="relative bg-elevated border border-border-primary rounded-[18px] w-[440px] p-[30px] animate-fadeUp">
            <h2 className="font-heading text-[22px] font-semibold text-text-primary mb-6">Add Member</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Full name</label>
                <input data-testid="add-member-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50" />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Gender</label>
                  <div className="flex gap-2">
                    {['M', 'F'].map(g => (
                      <button key={g} type="button" onClick={() => setForm(f => ({ ...f, gender: g }))} className="flex-1 py-[9px] rounded-[8px] border text-[13px] font-body cursor-pointer" style={{ background: form.gender === g ? 'rgba(200,169,81,.14)' : '#141722', borderColor: form.gender === g ? '#C8A951' : '#1F2433', color: form.gender === g ? '#E8D48B' : '#9398A6' }}>{g === 'M' ? 'Male' : 'Female'}</button>
                    ))}
                  </div>
                </div>
                <div className="w-[90px]">
                  <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Gen</label>
                  <input type="number" value={form.generation} onChange={e => setForm(f => ({ ...f, generation: +e.target.value }))} className="w-full bg-input border border-border-primary rounded-[9px] px-[12px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50" />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Born</label>
                  <input type="number" value={form.born} onChange={e => setForm(f => ({ ...f, born: e.target.value === '' ? '' : +e.target.value }))} placeholder="Optional" className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[11px] text-[14px] text-text-primary font-body outline-none focus:border-gold/50" />
                </div>
                <label className="flex items-center gap-2 self-end pb-[11px] cursor-pointer">
                  <input type="checkbox" checked={form.deceased} onChange={e => setForm(f => ({ ...f, deceased: e.target.checked }))} className="accent-gold" />
                  <span className="text-[13px] text-text-secondary">Deceased</span>
                </label>
              </div>
              <div>
                <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Parents</label>
                {form.parent_ids.map((pid, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <select value={pid} onChange={e => { const ids = [...form.parent_ids]; ids[i] = Number(e.target.value); setForm(f => ({ ...f, parent_ids: ids })) }} className="flex-1 bg-input border border-border-primary rounded-[9px] px-[12px] py-[11px] text-[13px] text-text-primary font-body outline-none cursor-pointer">
                      {members.map(om => <option key={om.id} value={om.id}>{om.name}</option>)}
                    </select>
                    <button type="button" onClick={() => setForm(f => ({ ...f, parent_ids: f.parent_ids.filter((_, j) => j !== i) }))} className="bg-transparent border border-error/40 text-error rounded-[9px] w-[38px] cursor-pointer text-[14px] font-body">{'\u2715'}</button>
                  </div>
                ))}
                {form.parent_ids.length < 2 && (
                  <button type="button" onClick={() => { const avail = members.find(om => !form.parent_ids.includes(om.id)); if (avail) setForm(f => ({ ...f, parent_ids: [...f.parent_ids, avail.id] })) }} className="text-[12px] text-gold cursor-pointer bg-transparent border border-gold/30 rounded-[8px] py-[6px] px-[12px] font-body">+ Add parent</button>
                )}
              </div>
              <div>
                <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px]">Spouse</label>
                <select value="" onChange={e => setForm(f => ({ ...f, spouse_id: e.target.value ? Number(e.target.value) : undefined }))} className="w-full bg-input border border-border-primary rounded-[9px] px-[12px] py-[11px] text-[13px] text-text-primary font-body outline-none cursor-pointer">
                  <option value="">None</option>
                  {members.filter(om => !om.spouse_id).map(om => <option key={om.id} value={om.id}>{om.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-7">
              <button type="button" onClick={() => setShowAdd(false)} className="bg-transparent border border-border-primary text-text-secondary rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-body cursor-pointer">Cancel</button>
              <button data-testid="add-member-submit" type="submit" disabled={!form.name.trim()} className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[10px] px-[17px] text-[13.5px] font-semibold cursor-pointer font-body disabled:opacity-50">Add member</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
