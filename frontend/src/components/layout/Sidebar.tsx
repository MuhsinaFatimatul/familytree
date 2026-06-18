import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth'
import { useUIStore } from '@/store/ui'
import { useLogout } from '@/lib/queries'

const NAV = [
  { key: 'tree', label: 'Family Tree', to: '/' },
  { key: 'events', label: 'Functions', to: '/functions' },
  { key: 'draw', label: 'Lucky Draw', to: '/lucky-draw' },
  { key: 'gallery', label: 'Gallery', to: '/gallery' },
  { key: 'announcements', label: 'Announcements', to: '/announcements' },
  { key: 'admin', label: 'Members', to: '/members' },
]

export default function Sidebar() {
  const isAdmin = useAuthStore(s => s.isAdmin)
  const clearAdmin = useAuthStore(s => s.clearAdmin)
  const theme = useUIStore(s => s.theme)
  const toggleTheme = useUIStore(s => s.toggleTheme)
  const logout = useLogout()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout.mutate(undefined, { onSuccess: () => { clearAdmin(); } })
  }

  return (
    <aside className="w-[248px] flex-none bg-sidebar-bg border-r border-sidebar-border flex flex-col" style={{ padding: '26px 0' }}>
      <div className="px-[26px] pb-[26px] flex items-center gap-3 border-b border-sidebar-border mb-[18px]">
        <div className="w-[38px] h-[38px] flex-none rounded-full border-[1.5px] border-gold flex items-center justify-center">
          <div className="w-[11px] h-[11px] bg-gold rotate-45" />
        </div>
        <div>
          <div className="font-heading text-[18px] font-semibold leading-none tracking-wide">Family Roots</div>
          <div className="text-[10.5px] tracking-[2.5px] uppercase text-gold mt-1">The Metro Family</div>
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-[3px] px-[14px]">
        {NAV.map(item => (
          <NavLink
            key={item.key}
            to={item.to}
            data-testid={`nav-${item.key}`}
            className={({ isActive }) =>
              `flex items-center gap-[13px] w-full text-left border-none cursor-pointer py-[11px] px-[13px] rounded-[9px] font-body text-[14px] font-medium transition-colors duration-[180ms] ${
                isActive ? 'bg-gold/[.12] text-text-primary' : 'bg-transparent text-text-secondary hover:bg-white/5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`w-[7px] h-[7px] flex-none rotate-45 transition-colors duration-[180ms] ${isActive ? 'bg-gold' : 'bg-[#2C3142]'}`} />
                <span className="flex-1">{item.label}</span>
                {item.key === 'admin' && !isAdmin && (
                  <span className="text-[10px] text-text-muted">{'\u25CF'}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-[18px] mx-[14px]">
        <button onClick={toggleTheme} className="flex items-center gap-[10px] w-full bg-transparent border border-sidebar-border text-text-secondary rounded-[9px] py-[9px] px-[13px] text-[12px] cursor-pointer font-body hover:border-gold/40 hover:text-text-primary transition-colors">
          <span className="text-[15px]">{theme === 'dark' ? '\u2600' : '\u263E'}</span>
          <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </div>

      <div className="px-[18px] pt-4 mt-[14px] mx-[14px] border-t border-sidebar-border">
        {isAdmin ? (
          <div className="flex items-center gap-[11px]">
            <div className="w-[34px] h-[34px] rounded-full bg-gradient-to-b from-gold-light to-gold text-bg flex items-center justify-center font-bold text-[13px]">AD</div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-semibold">Admin</div>
              <div className="text-[11px] text-living">{'\u25CF'} CRUD enabled</div>
            </div>
            <button data-testid="logout" onClick={handleLogout} className="bg-transparent border border-border-tertiary text-text-secondary rounded-[7px] px-[10px] py-[6px] text-[11px] cursor-pointer hover:text-text-primary">
              Exit
            </button>
          </div>
        ) : (
          <>
            <button data-testid="open-login" onClick={() => navigate('/admin/login')} className="flex items-center gap-[10px] w-full bg-transparent border border-border-secondary text-gold rounded-[9px] py-[11px] px-[13px] text-[13px] font-medium cursor-pointer font-body hover:border-gold/50">
              <span className="w-[7px] h-[7px] rotate-45 bg-gold" />
              Admin login
            </button>
            <div className="text-[11px] text-text-muted mt-[10px] leading-[1.5] px-[2px]">Public viewing is open to everyone. Sign in to edit.</div>
          </>
        )}
      </div>
    </aside>
  )
}
