export const COLORS = {
  bg: '#0B0D14',
  surface: '#141722',
  elevated: '#1A1E2C',
  input: '#0E1119',
  borderPrimary: '#1F2433',
  borderSecondary: '#232838',
  borderTertiary: '#2A3043',
  gold: '#C8A951',
  goldLight: '#E8D48B',
  textPrimary: '#EFECE2',
  textSecondary: '#8A8F9E',
  textMuted: '#5A5E6B',
  living: '#5BB98C',
  male: '#5B8FB1',
  female: '#C77B8B',
  deceased: '#565A68',
  error: '#D98A8A',
  sidebarBg: '#0E1119',
  sidebarBorder: '#1C2030',
} as const

export const ringColor = (gender: string, dead: boolean) =>
  dead ? COLORS.deceased : gender === 'F' ? COLORS.female : COLORS.male

export const initials = (name: string) =>
  name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

export const fmt = (n: number) => `\u20B9${n.toLocaleString('en-IN')}`
