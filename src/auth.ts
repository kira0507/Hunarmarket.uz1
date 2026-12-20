export type Role = 'customer' | 'professional' | 'admin'
export type Profile = { id: string; name: string; email: string; phone: string; role: Role }
export type Registration = Omit<Profile, 'id' | 'role'> & { role: Exclude<Role, 'admin'>; password: string }
type Account = Profile & { salt: string; verifier: string }
export interface AuthService {
  readonly mode: 'demo' | 'live'
  current(): Profile | null
  subscribe(callback: () => void): () => void
  register(input: Registration): Promise<Profile>
  login(identifier: string, password: string, remember: boolean): Promise<Profile>
  reset(identifier: string): Promise<'demo' | 'sent'>
  logout(): void
}
const accountsKey = 'hunarmarket-demo-accounts-v1'
const sessionKey = 'hunarmarket-demo-session-v1'
export const demoCredentials = { email: 'admin@example.test', password: 'DemoAdmin2026!' }
const admin: Profile = { id: 'demo-admin', name: 'Demo administrator', email: demoCredentials.email, phone: '', role: 'admin' }
export const normalizePhone = (phone: string) => phone.replace(/[\s()-]/g, '')
export const isPhone = (phone: string) => /^\+?[1-9]\d{8,14}$/.test(normalizePhone(phone))
export const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
export const isIdentifier = (value: string) => isEmail(value) || isPhone(value)
export const strongPassword = (value: string) => value.length >= 10 && value.length <= 128 && /\p{L}/u.test(value) && /\d/.test(value)
const hex = (value: Uint8Array) => Array.from(value, (byte) => byte.toString(16).padStart(2, '0')).join('')
async function verifier(password: string, salt: string) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600_000 }, key, 256)))
}
function accounts(): Account[] {
  try { return JSON.parse(localStorage.getItem(accountsKey) || '[]') } catch { return [] }
}
function readSession(): Profile | null {
  try {
    const id = sessionStorage.getItem(sessionKey) || localStorage.getItem(sessionKey)
    return id === admin.id ? admin : profile(accounts().find((a) => a.id === id))
  } catch { return null }
}
function profile(account?: Account): Profile | null {
  if (!account || !['customer', 'professional'].includes(account.role)) return null
  const { id, name, email, phone, role } = account
  return { id, name, email, phone, role }
}
let session = readSession()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())
function begin(user: Profile, remember: boolean) {
  localStorage.removeItem(sessionKey)
  sessionStorage.removeItem(sessionKey)
  ;(remember ? localStorage : sessionStorage).setItem(sessionKey, user.id)
  session = user
  emit()
  return user
}
window.addEventListener('storage', (e) => {
  if (e.key === sessionKey) { session = readSession(); emit() }
})

// Replace this adapter with Supabase Auth and verify privileges on the server.
// Local sessions and demo credentials are intentionally not a security boundary.
export const auth: AuthService = {
  mode: 'demo',
  current: () => session,
  subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback) },
  async register(input) {
    const email = input.email.trim().toLowerCase()
    const phone = normalizePhone(input.phone)
    const name = input.name.trim()
    if (name.length < 2 || !isEmail(email) || !isPhone(phone) || !strongPassword(input.password) || !['customer', 'professional'].includes(input.role)) throw new Error('Check the highlighted fields.')
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
    const credential = await verifier(input.password, salt)
    const rows = accounts()
    if (email === admin.email || rows.some((a) => a.email === email || a.phone === phone)) throw new Error('A demo account already uses that email or phone.')
    const user: Profile = { id: crypto.randomUUID(), name, email, phone, role: input.role }
    localStorage.setItem(accountsKey, JSON.stringify([...rows, { ...user, salt, verifier: credential }]))
    return begin(user, false)
  },
  async login(identifier, password, remember) {
    const id = identifier.trim().toLowerCase()
    if (id === admin.email && password === demoCredentials.password) return begin(admin, remember)
    const account = accounts().find((a) => a.email === id || a.phone === normalizePhone(id))
    const user = profile(account)
    if (!account || !user || await verifier(password, account.salt) !== account.verifier) throw new Error('The email, phone or password is incorrect.')
    return begin(user, remember)
  },
  async reset() { return 'demo' },
  logout() {
    try { localStorage.removeItem(sessionKey); sessionStorage.removeItem(sessionKey) } finally { session = null; emit() }
  },
}

export const canAccess = (profile: Profile | null, role: Role) => profile?.role === role
export const accountHref = (profile: Profile) => profile.role === 'admin' ? `${import.meta.env.BASE_URL}admin` : `#account/${profile.role}`
