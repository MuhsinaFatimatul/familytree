import { ringColor, initials as getInitials } from '@/lib/tokens'
import type { Member } from '@/types'

interface Props {
  member: Member
  showOverlay?: boolean
  onClick: () => void
}

export default function MemberNode({ member: m, showOverlay, onClick }: Props) {
  const ring = ringColor(m.gender, m.deceased)
  const ini = getInitials(m.name)

  return (
    <div
      data-interactive
      data-testid={`member-node-${m.id}`}
      onClick={onClick}
      className="absolute w-[108px] text-center cursor-pointer animate-fadeUp"
      style={{ left: m.x ?? 0, top: m.y ?? 0 }}
    >
      <div className="relative w-[72px] h-[72px] mx-auto rounded-full p-[3px]"
        style={{
          background: m.deceased ? '#3A3E4B' : `linear-gradient(140deg, ${ring}, ${ring}55)`,
          boxShadow: showOverlay ? '0 0 0 4px rgba(200,169,81,.18), 0 0 26px rgba(200,169,81,.35)' : '0 10px 26px rgba(0,0,0,.5)',
        }}>
        <div className="w-full h-full rounded-full flex items-center justify-center font-heading text-[20px] border-2 border-input"
          style={{
            background: 'var(--node-inner)',
            color: m.deceased ? 'var(--deceased)' : 'var(--gold-light)',
            filter: m.deceased ? 'grayscale(1) opacity(.7)' : 'none',
          }}>
          {m.photo_url ? (
            <img src={m.photo_url} alt={m.name} className="w-full h-full rounded-full object-cover" style={{ filter: m.deceased ? 'grayscale(1) opacity(.8)' : 'none' }} />
          ) : ini}
        </div>
        {m.deceased && (
          <div title="Deceased" className="absolute -bottom-[2px] -right-[2px] w-[22px] h-[22px] rounded-full bg-input border-[1.5px] border-[#4A4E5B] flex items-center justify-center text-text-secondary text-[11px]">{'\u271D'}</div>
        )}
        {showOverlay && (
          <div data-testid={`attendance-badge-${m.id}`} title="Attended" className="absolute -top-[3px] -right-[3px] w-[20px] h-[20px] rounded-full bg-gradient-to-b from-gold-light to-gold border-2 border-input flex items-center justify-center text-bg text-[11px] font-bold">{'\u2713'}</div>
        )}
      </div>
      <div className="text-[13px] font-semibold mt-[9px] leading-[1.2]" style={{ color: m.deceased ? 'var(--deceased)' : 'var(--text-primary)' }}>{m.name}</div>
      <div className="text-[10px] tracking-[.5px] text-text-muted mt-[3px] font-body">{m.code}</div>
    </div>
  )
}
