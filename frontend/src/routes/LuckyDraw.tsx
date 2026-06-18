import { useState, useRef, useCallback } from 'react'
import { useMembers, useEvents, useDraws, useCreateDraw } from '@/lib/queries'
import { initials } from '@/lib/tokens'

const ITEM_H = 86

export default function LuckyDraw() {
  const { data: members = [] } = useMembers()
  const { data: events = [] } = useEvents()
  const { data: draws = [] } = useDraws()
  const createDraw = useCreateDraw()

  const [drawType, setDrawType] = useState('individual')
  const [pool, setPool] = useState('all')
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<{ label: string; type: string; winners: typeof members } | null>(null)
  const [reel, setReel] = useState<string[]>([])
  const [reelOffset, setReelOffset] = useState(0)
  const reelRef = useRef<HTMLDivElement>(null)

  const living = members.filter(m => !m.deceased)
  const eligible = pool === 'all' ? living : living.filter(m => {
    const ev = events.find(e => String(e.id) === pool)
    return ev?.attendance.some(a => a.member_id === m.id && a.present)
  })

  const doDraw = useCallback(() => {
    if (spinning || !eligible.length) return
    setResult(null)
    const names = eligible.map(m => m.name)
    const reelNames: string[] = []
    for (let i = 0; i < 26; i++) reelNames.push(names[Math.floor(Math.random() * names.length)])
    reelNames.push(names[0], names[1] || names[0], names[2] || names[0])
    setReel(reelNames)
    setReelOffset(0)
    setSpinning(true)

    setTimeout(() => setReelOffset(-(ITEM_H * (reelNames.length - 3))), 60)

    createDraw.mutate({ draw_type: drawType, pool }, {
      onSuccess: (resp) => {
        setTimeout(() => {
          setSpinning(false)
          setResult({
            label: resp.data.winner_label,
            type: drawType,
            winners: [{ name: resp.data.winner_label } as (typeof members)[0]],
          })
        }, 3000)
      },
      onError: () => { setTimeout(() => setSpinning(false), 3000) },
    })
  }, [spinning, eligible, drawType, pool, createDraw])

  const poolOpts = [{ id: 'all', name: 'All members' }, ...events.map(e => ({ id: String(e.id), name: e.name }))]

  return (
    <div className="flex flex-col h-full">
      <header className="flex-none p-[24px_34px] border-b border-sidebar-border">
        <h1 className="font-heading text-[30px] font-semibold">Lucky Draw</h1>
        <p className="text-[13.5px] text-text-secondary mt-[7px]">Spin to choose a winner {'\u2014'} deceased members are excluded automatically</p>
      </header>
      <div className="flex-1 overflow-auto p-[30px_34px] flex gap-[30px] items-start">
        <div className="flex-1 min-w-0 max-w-[560px]">
          <div className="flex gap-[9px] mb-4">
            {[['individual', 'Individual'], ['couple', 'Couple'], ['branch', 'Family branch']].map(([k, l]) => (
              <button key={k} data-testid={`draw-type-${k}`} onClick={() => !spinning && setDrawType(k)} className="flex-1 cursor-pointer font-body text-[13.5px] font-medium py-[11px] rounded-[9px] border transition-colors" style={{ background: drawType === k ? 'rgba(200,169,81,.14)' : '#141722', borderColor: drawType === k ? '#C8A951' : '#1F2433', color: drawType === k ? '#E8D48B' : '#9398A6' }}>{l}</button>
            ))}
          </div>
          <div className="flex items-center gap-[11px] bg-surface border border-border-primary rounded-[9px] p-[11px_15px] mb-6">
            <span className="text-[11px] tracking-[1px] uppercase text-text-secondary">Pool</span>
            <select data-testid="draw-pool" value={pool} onChange={e => setPool(e.target.value)} className="flex-1 bg-transparent border-none text-gold-light text-[13.5px] font-body outline-none cursor-pointer">
              {poolOpts.map(p => <option key={p.id} value={p.id} className="bg-surface">{p.name}</option>)}
            </select>
            <span className="text-[12px] text-text-muted">{eligible.length} eligible</span>
          </div>

          <div className="relative h-[258px] rounded-[18px] overflow-hidden border border-[#2A2E1E]" style={{ background: 'radial-gradient(120% 90% at 50% 50%, #1A1E2C, #0E1119)', boxShadow: 'inset 0 0 60px rgba(0,0,0,.6)' }}>
            <div className="absolute left-0 right-0 top-[86px] h-[86px] border-t border-b border-gold/40 bg-gold/5 z-[3] pointer-events-none" />
            <div className="absolute left-0 right-0 top-0 h-[86px] bg-gradient-to-b from-[#10131C] to-transparent z-[4] pointer-events-none" />
            <div className="absolute left-0 right-0 bottom-0 h-[86px] bg-gradient-to-t from-[#10131C] to-transparent z-[4] pointer-events-none" />

            {result ? (
              <div className="absolute inset-0 z-[5] flex items-center justify-center animate-fadeUp">
                <div className="text-center">
                  <div className="text-[10.5px] tracking-[3px] uppercase text-gold mb-[14px]">{result.type === 'couple' ? 'Couple drawn' : result.type === 'branch' ? 'Branch drawn' : 'Winner'}</div>
                  <div className="flex gap-[14px] justify-center mb-3">
                    <div className="text-center">
                      <div className="w-16 h-16 mx-auto rounded-full p-[3px] bg-gradient-to-br from-gold-light to-gold animate-pulseGold">
                        <div className="w-full h-full rounded-full bg-[#161A28] flex items-center justify-center font-heading text-[20px] text-gold-light border-2 border-input">{initials(result.label)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="font-heading text-[26px] font-semibold text-[#F3EFE2] animate-glowText">{result.label}</div>
                </div>
              </div>
            ) : (
              <>
                <div data-testid="draw-reel" ref={reelRef} className="relative will-change-transform" style={{ transform: `translateY(${reelOffset}px)`, transition: spinning ? 'transform 2.9s cubic-bezier(.12,.78,.18,1)' : 'none' }}>
                  {reel.map((nm, i) => (
                    <div key={i} className="h-[86px] flex items-center justify-center font-heading text-[23px] text-[#9398A6]">{nm}</div>
                  ))}
                </div>
                {!reel.length && (
                  <div className="absolute inset-0 flex items-center justify-center font-heading text-[22px] text-[#3A3E4B]">Ready to draw</div>
                )}
              </>
            )}
          </div>

          <button data-testid="draw-button" onClick={doDraw} className="w-full mt-6 bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[11px] py-4 text-[16px] font-bold cursor-pointer font-body tracking-wide" style={{ boxShadow: '0 14px 34px rgba(200,169,81,.22)' }}>{spinning ? 'Drawing\u2026' : 'Draw'}</button>
        </div>

        <div className="w-[340px] flex-none">
          <div className="text-[11px] tracking-[2px] uppercase text-text-secondary mb-[14px]">Draw history</div>
          <div className="bg-surface border border-border-primary rounded-[13px] overflow-hidden">
            {draws.map(h => (
              <div key={h.id} data-testid={`draw-history-${h.id}`} className="p-[15px_18px] border-b border-sidebar-border flex items-center gap-[13px]">
                <div className="w-[6px] h-[6px] rotate-45 bg-gold flex-none" />
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] font-semibold text-text-primary">{h.winner_label}</div>
                  <div className="text-[11.5px] text-text-secondary mt-[3px]">{h.draw_type} {'\u00B7'} {h.pool === 'all' ? 'All members' : h.pool}</div>
                </div>
                <div className="text-[11px] text-text-muted whitespace-nowrap">{h.created_at?.slice(0, 10)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
