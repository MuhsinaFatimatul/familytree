import { useState, useRef, useCallback, useEffect } from 'react'
import { useMembers, useEvents } from '@/lib/queries'
import { useUIStore } from '@/store/ui'
import { useAuthStore } from '@/store/auth'
import MemberNode from '@/components/tree/MemberNode'
import MemberDrawer from '@/components/tree/MemberDrawer'
import type { Member } from '@/types'

const MIN_ZOOM = 0.3
const MAX_ZOOM = 2
const ZOOM_STEP = 0.15

function buildLinks(members: Member[]) {
  if (!members.length) return []
  const byId = (id: number) => members.find(m => m.id === id)
  const links: { parentIds: number[]; childIds: number[] }[] = []
  const childrenSeen = new Set<number>()
  members.forEach(m => {
    if (m.children_ids.length && !childrenSeen.has(m.id)) {
      const spouse = m.spouse_id ? byId(m.spouse_id) : null
      links.push({ parentIds: spouse ? [m.id, spouse.id] : [m.id], childIds: m.children_ids })
      m.children_ids.forEach(c => childrenSeen.add(c))
      if (spouse) childrenSeen.add(spouse.id)
    }
  })
  return links
}

export default function FamilyTree() {
  const { data: members = [] } = useMembers()
  const { data: events = [] } = useEvents()
  const openDrawer = useUIStore(s => s.openDrawer)
  const isAdmin = useAuthStore(s => s.isAdmin)
  const [overlayEventId, setOverlayEventId] = useState('')
  const [showBday, setShowBday] = useState(true)
  const [zoom, setZoom] = useState(0.85)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const isPanning = useRef(false)
  const panStart = useRef({ x: 0, y: 0, px: 0, py: 0 })
  const containerRef = useRef<HTMLDivElement>(null)

  const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) {
      setZoom(z => clampZoom(z - e.deltaY * 0.01))
    } else {
      setZoom(z => clampZoom(z - e.deltaY * 0.003))
    }
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  const dragMoved = useRef(false)
  const pointerId = useRef<number | null>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!isPanning.current) return
      const dx = e.clientX - panStart.current.x
      const dy = e.clientY - panStart.current.y
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved.current = true
      setPan({ x: panStart.current.px + dx, y: panStart.current.py + dy })
    }
    const onUp = () => { isPanning.current = false; pointerId.current = null }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp) }
  }, [])

  const onCanvasPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    if (e.target !== e.currentTarget && (e.target as HTMLElement).closest('[data-interactive]')) return
    isPanning.current = true
    dragMoved.current = false
    pointerId.current = e.pointerId
    panStart.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }
  }

  const overlayEvent = events.find(e => String(e.id) === overlayEventId)
  const overlaySet = new Set(overlayEvent?.attendance.filter(a => a.present).map(a => a.member_id) ?? [])

  const links = buildLinks(members)
  const byId = (id: number) => members.find(m => m.id === id)

  const cx = (m: Member) => (m.x ?? 0) + 54
  const gens = new Set(members.map(m => m.generation))

  return (
    <div className="flex flex-col h-full">
      <header className="flex-none p-[24px_34px] border-b border-sidebar-border flex items-end justify-between gap-5 flex-wrap">
        <div className="flex-none">
          <h1 className="font-heading text-[30px] font-semibold leading-none whitespace-nowrap">Family Tree</h1>
          <p className="text-[13.5px] text-text-secondary mt-[7px]">{gens.size} generations {'\u00B7'} {members.length} members {'\u00B7'} founded 1952</p>
        </div>
        <div className="flex items-center gap-3">
          <button data-testid="toggle-birthday" onClick={() => setShowBday(!showBday)} className="flex items-center gap-2 cursor-pointer font-body text-[12.5px] rounded-[9px] py-2 px-[13px] transition-colors border" style={{
            background: showBday ? 'rgba(199,123,139,.12)' : 'transparent',
            borderColor: showBday ? 'rgba(199,123,139,.35)' : '#2A3043',
            color: showBday ? '#C77B8B' : '#8A8F9E',
          }}>
            <span className="w-[7px] h-[7px] rotate-45 bg-female" />Birthdays
          </button>
          <div className="flex items-center gap-[9px] bg-surface border border-border-secondary rounded-[9px] py-[7px] px-[13px]">
            <span className="text-[11px] tracking-[1px] uppercase text-text-secondary">Attendance</span>
            <select data-testid="tree-overlay" value={overlayEventId} onChange={e => setOverlayEventId(e.target.value)} className="bg-transparent border-none text-gold-light text-[13px] font-body outline-none cursor-pointer">
              <option value="" className="bg-surface">Off</option>
              {events.map(ev => <option key={ev.id} value={String(ev.id)} className="bg-surface">{ev.name}</option>)}
            </select>
          </div>
          {isAdmin && (
            <button data-testid="add-member" className="bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[9px] px-4 text-[13px] font-semibold cursor-pointer font-body">+ Add member</button>
          )}
        </div>
      </header>

      <div ref={containerRef} className="flex-1 overflow-hidden relative cursor-grab active:cursor-grabbing" style={{ background: 'var(--canvas-bg)' }} onPointerDown={onCanvasPointerDown}>
        <div data-interactive className="absolute bottom-5 right-5 z-10 flex flex-col gap-1">
          <button onClick={() => setZoom(z => clampZoom(z + ZOOM_STEP))} className="w-9 h-9 rounded-lg bg-surface/90 border border-border-primary text-text-primary text-lg font-bold cursor-pointer hover:bg-elevated/90 flex items-center justify-center">+</button>
          <button onClick={() => { setZoom(0.85); setPan({ x: 0, y: 0 }) }} className="w-9 h-9 rounded-lg bg-surface/90 border border-border-primary text-text-secondary text-[10px] cursor-pointer hover:bg-elevated/90 flex items-center justify-center">{Math.round(zoom * 100)}%</button>
          <button onClick={() => setZoom(z => clampZoom(z - ZOOM_STEP))} className="w-9 h-9 rounded-lg bg-surface/90 border border-border-primary text-text-primary text-lg font-bold cursor-pointer hover:bg-elevated/90 flex items-center justify-center">{'\u2212'}</button>
        </div>
        {showBday && (
          <div data-interactive data-testid="birthday-widget" className="absolute top-[18px] right-[26px] w-[236px] bg-surface border border-[#2A2E1E] rounded-[13px] p-[17px_18px] z-10" style={{ boxShadow: '0 20px 60px rgba(0,0,0,.45)' }}>
            <button data-testid="birthday-close" onClick={() => setShowBday(false)} className="absolute top-[11px] right-[11px] w-6 h-6 rounded-full bg-black/25 border border-border-tertiary text-text-secondary cursor-pointer text-[14px] flex items-center justify-center">{'\u00D7'}</button>
            <div className="text-[10.5px] tracking-[2px] uppercase text-gold mb-[11px]">Upcoming birthday</div>
            <div className="flex items-center gap-3">
              <div className="w-[46px] h-[46px] flex-none rounded-full border-[1.5px] border-female bg-elevated flex items-center justify-center font-heading text-gold-light text-[16px]">CB</div>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold whitespace-nowrap">Chiara Bianchi</div>
                <div className="text-[12.5px] text-text-secondary mt-[3px]">Turns 34 {'\u00B7'} Jun 24</div>
              </div>
            </div>
            <div className="mt-[13px] text-[12px] text-gold-light bg-gold/[.08] rounded-[7px] py-[7px] px-[10px] text-center">in 6 days</div>
          </div>
        )}

        <div className="relative w-[1280px] h-[1040px] origin-top-left" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
          <svg width="1280" height="1040" className="absolute inset-0 pointer-events-none">
            {links.map((link, li) => {
              const parents = link.parentIds.map(id => byId(id)).filter(Boolean) as Member[]
              if (parents.length === 2) {
                const [a, b] = parents
                const y = (a.y ?? 0) + 36
                return <path key={`m-${li}`} d={`M ${cx(a)} ${y} L ${cx(b)} ${y}`} fill="none" stroke="rgba(200,169,81,.4)" strokeWidth={1.5} strokeDasharray="4 4" />
              }
              return null
            })}
            {links.map((link, li) => {
              const parents = link.parentIds.map(id => byId(id)).filter(Boolean) as Member[]
              const midX = parents.length === 2 ? (cx(parents[0]) + cx(parents[1])) / 2 : cx(parents[0])
              const startY = (parents[0].y ?? 0) + 78
              return link.childIds.map((cid, ci) => {
                const child = byId(cid)
                if (!child) return null
                const ex = cx(child), ey = (child.y ?? 0) - 6
                const my = (startY + ey) / 2
                return <path key={`c-${li}-${ci}`} d={`M ${midX} ${startY} C ${midX} ${my}, ${ex} ${my}, ${ex} ${ey}`} fill="none" stroke="#2C3142" strokeWidth={2} />
              })
            })}
          </svg>

          {members.map(m => (
            <MemberNode key={m.id} member={m} showOverlay={overlaySet.has(m.id) && !m.deceased} onClick={() => openDrawer(m.id)} />
          ))}
        </div>
      </div>
      <MemberDrawer />
    </div>
  )
}
