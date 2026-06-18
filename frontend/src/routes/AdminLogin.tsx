import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLogin } from '@/lib/queries'
import { useAuthStore } from '@/store/auth'

export default function AdminLogin() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const login = useLogin()
  const navigate = useNavigate()
  const setAdmin = useAuthStore(s => s.setAdmin)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    login.mutate({ username: 'admin', password }, {
      onSuccess: () => {
        setAdmin(true)
        navigate('/')
      },
      onError: () => setError('Wrong password'),
    })
  }

  return (
    <div className="flex items-center justify-center h-full">
      <form onSubmit={handleSubmit} className="w-[360px] text-center">
        <div className="w-[72px] h-[72px] mx-auto mb-6 rounded-full bg-gradient-to-br from-gold-light to-gold flex items-center justify-center">
          <span className="text-bg font-heading text-[28px] font-bold">{'\u25C6'}</span>
        </div>
        <h1 className="font-heading text-[26px] font-semibold text-text-primary">Family Roots</h1>
        <p className="text-[13.5px] text-text-secondary mt-2 mb-8">Admin sign-in</p>
        <div className="bg-surface border border-border-primary rounded-[14px] p-[26px]">
          <label className="block text-[11px] tracking-[1px] uppercase text-text-secondary mb-[7px] text-left">Password</label>
          <input data-testid="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-input border border-border-primary rounded-[9px] px-[14px] py-[12px] text-[15px] text-text-primary font-body outline-none focus:border-gold/50" placeholder="Enter admin password" autoFocus />
          {error && <div data-testid="login-error" className="text-error text-[13px] mt-3 text-left">{error}</div>}
          <button data-testid="login-submit" type="submit" disabled={!password} className="w-full mt-5 bg-gradient-to-b from-gold-light to-gold text-bg border-none rounded-[9px] py-[12px] text-[14px] font-semibold cursor-pointer font-body disabled:opacity-50" style={{ boxShadow: '0 10px 26px rgba(200,169,81,.18)' }}>Sign in</button>
        </div>
        <p className="text-[12px] text-text-muted mt-5">Demo password: metro</p>
      </form>
    </div>
  )
}
