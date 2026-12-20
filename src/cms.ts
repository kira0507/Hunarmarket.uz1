import { useEffect, useSyncExternalStore } from 'react'
import { auth, canAccess } from './auth'
import { hasTranslation, translate, type Language } from './i18n'

export type Collection = 'categories' | 'services' | 'professionals' | 'posts' | 'blogCategories' | 'pages' | 'faq' | 'banners' | 'users' | 'reviews' | 'requests' | 'listings' | 'homepage' | 'footer' | 'settings' | 'activity'
export type Entry = { id: string; name: string; status: string; created: string; order: number; [key: string]: string | number }
export type CMS = Record<Collection, Entry[]>
const key = 'hunarmarket-demo-content-v1'
const groups = [
  ['Home and Property Services', 'Plumber', 'Electrician', 'General Construction Worker', 'Mason / Bricklayer', 'Tiler', 'Drywall Installer', 'Painter / Decorator', 'Furniture Specialist', 'Window Installer', 'Roofer', 'General Craftsman', 'Appliance Repair Technician'],
  ['Furniture and Interior', 'Furniture Repair Technician', 'Furniture Upholsterer', 'Furniture Assembler', 'Curtain Installer', 'Carpet Installer'],
  ['Automotive and Transportation', 'Auto Mechanic', 'Auto Electrician', 'Car Washer', 'Auto Body Repair Technician', 'Tire Repair Specialist', 'Brake Technician'],
  ['Personal and Fashion Services', "Men's Tailor", "Women's Tailor", 'Suit Tailor', 'Shoe Repair Specialist', 'Leather Craftsman'],
  ['Gardening and Landscaping', 'Landscape Designer', 'Gardener', 'Tree Specialist', 'Lawn Care Technician', 'Irrigation System Installer', 'Fence Installer'],
  ['Climate Control Systems', 'Air Conditioning Technician', 'Heating System Installer', 'Gas Installer', 'Boiler Repair Technician'],
  ['Smart Home and Security', 'CCTV Installer', 'Smart Home Technician', 'Intercom Installer', 'Internet Setup Technician'],
  ['Industrial and Specialized Services', 'Welder', 'Blacksmith', 'Metal Fabricator', 'Generator Technician'],
  ['Cleaning and Maintenance', 'House Cleaner', 'Office Cleaner', 'Window Cleaner', 'Post-Construction Cleaner'],
  ['Beauty and Personal Care', "Women's Hairdresser", "Men's Barber", 'Manicurist', 'Pedicurist', 'Makeup Artist', 'Massage Therapist', 'Hair Removal Specialist', 'Cosmetologist'],
  ['Computer and Phone Repair', 'Computer Technician', 'Laptop Repair Specialist', 'Data Recovery Specialist', 'Mobile Phone Technician', 'Screen Replacement Specialist', 'Tablet Repair Specialist'],
]
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString()
const entry = (id: string, name: string, status = 'Active', extra: Partial<Entry> = {}): Entry =>
  ({ id, name, status, order: 0, created: ago(0), ...extra } as Entry)

const seed: CMS = {
  categories: groups.map(([name], order) => entry(`c${order}`, name, 'Active', { order, slug: slugify(name) })),
  services: groups.flatMap(([, ...items], group) => items.map((name, i) => entry(`s${group}-${i}`, name, 'Active', { order: i, category: `c${group}`, slug: slugify(name) }))),
  users: ['Aziza Karimova', 'Javlon Rakhimov', 'Malika Umarova', 'Bekzod Aliyev', 'Dilnoza Akramova', 'Sardor Yusufov', 'Nozima Tursunova', 'Kamol Saidov'].map((name, i) => entry(`u${i}`, name, i === 6 ? 'Suspended' : 'Active', { email: `demo${i + 1}@example.test`, roles: i % 2 ? 'customer, professional' : 'customer', created: ago(i) })),
  professionals: [
    entry('p1', 'Javlon Rakhimov', 'Pending', { profession: 'Plumber', categories: 'c0', services: 's0-0', region: 'Tashkent', district: 'Chilonzor', rating: 4.8 }),
    entry('p2', 'Bekzod Aliyev', 'Verified', { profession: 'Gardener', categories: 'c4', services: 's4-1', region: 'Fergana', district: 'Fergana', created: ago(1), rating: 4.9 }),
    entry('p3', 'Sardor Yusufov', 'Reported', { profession: 'Electrician', categories: 'c0', services: 's0-1', region: 'Tashkent', district: 'Yunusobod', created: ago(2) }),
    entry('p4', 'Kamol Saidov', 'Pending', { profession: 'Auto mechanic', categories: 'c2', services: 's2-0', region: 'Samarkand', district: 'Samarkand', created: ago(3) }),
  ],
  posts: [
    entry('post1', 'A seasonal guide to starting your garden', 'Published', { slug: 'seasonal-garden-guide', category: 'b1', description: 'A sample article for the local CMS preview.', body: '## Start with the soil\nCheck what grows well in your region before choosing seeds.', created: ago(2) }),
    entry('post2', 'Before you hire: five questions to ask', 'Draft', { slug: 'before-you-hire', category: 'b2', created: ago(1) }),
  ],
  blogCategories: [entry('b1', 'Gardening'), entry('b2', 'Home & repair', 'Active', { order: 1 })],
  pages: ['About Us', 'Contact', 'FAQ', 'Terms and Conditions', 'Privacy Policy'].map((name, i) => entry(`page${i}`, name, i < 3 ? 'Published' : 'Draft', { slug: ['about', 'contact', 'faq', 'terms', 'privacy'][i], order: i })),
  faq: [entry('faq1', 'How do I find a service?', 'Active', { group: 'Getting started', body: 'Open Services and choose a category to see its available services.' })],
  banners: [],
  reviews: [entry('r1', 'Garden consultation', 'Visible', { professional: 'p2', rating: 5, body: 'Clear and useful advice.', created: ago(2) }), entry('r2', 'Electrical work report', 'Reported', { professional: 'p3', rating: 2, body: 'Demo complaint for moderation.' })],
  requests: ['Kitchen sink repair', 'Garden irrigation quote', 'Install a ceiling light', 'Repair a garden fence'].map((name, i) => entry(`q${i}`, name, i < 2 ? 'Open' : 'Completed', { created: ago(i) })),
  listings: ['Orchard rental', 'Greenhouse plot', 'Drip irrigation kit'].map((name, i) => entry(`l${i}`, name, 'Active', { created: ago(i) })),
  homepage: [entry('home', 'Homepage')],
  footer: [entry('footer', 'Footer')],
  settings: [entry('settings', 'HunarMarket', 'Active', { language: 'uz', languages: 'uz, ru, en' })],
  activity: [
    entry('a1', 'Garden guide published', 'Published', { collection: 'Blog', created: ago(0) }),
    entry('a2', 'Gardener profile verified', 'Updated', { collection: 'Professionals', created: ago(1) }),
    entry('a3', 'Initial service catalog imported', 'Created', { collection: 'Categories', created: ago(2) }),
  ],
}

function read(): CMS {
  try { const raw = localStorage.getItem(key); return raw ? { ...seed, ...JSON.parse(raw) } : seed } catch { return seed }
}
let data = read()
const listeners = new Set<() => void>()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
export const getCMS = () => data
export function useCMS() {
  const state = useSyncExternalStore(subscribe, getCMS)
  useEffect(() => {
    const update = (event: StorageEvent) => { if (event.key === key) { data = read(); notify() } }
    window.addEventListener('storage', update)
    return () => window.removeEventListener('storage', update)
  }, [])
  return state
}
export const text = (row: Entry | undefined, field: string) => String(row?.[field] ?? '')
export const list = (value: string) => value.split(',').map((v) => v.trim()).filter(Boolean)
export const ordered = (rows: Entry[]) => [...rows].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
// Canonical fields in the exported CMS are English. Names, contacts, and other
// language-neutral data can retain their original value; missing prose is omitted.
export function localized(row: Entry | undefined, field: string, lang: Language, neutral = false) {
  const explicit = text(row, `${field}_${lang}`).trim()
  if (explicit) return explicit
  const source = text(row, field)
  if (!source || lang === 'en' || neutral) return source
  if (hasTranslation(source)) return translate(lang, source)
  return field === 'name' ? translate(lang, 'Translation unavailable') : ''
}
export const published = (row: Entry, now = Date.now()) => row.status === 'Published' || (row.status === 'Scheduled' && Boolean(row.schedule) && Date.parse(text(row, 'schedule')) <= now)
export const safeLink = (value: string) => /^(?:https?:\/\/|mailto:|tel:|#|\/(?![\\/]))/i.test(value.trim()) ? value.trim() : undefined
export const safeImage = (value: string) => /^(?:https?:\/\/|\/(?![\\/])|data:image\/(?:jpeg|png|webp|gif);base64,)/i.test(value.trim()) ? value.trim() : undefined
export const activeCategories = (all: Entry[]) => ordered(all).filter((row) => {
  let next: Entry | undefined = row
  const seen = new Set<string>()
  while (next) {
    if (next.status !== 'Active' || seen.has(next.id)) return false
    seen.add(next.id)
    const parent: string = text(next, 'parent')
    if (!parent) return true
    next = all.find((item) => item.id === parent)
  }
  return false
})
function commit(next: CMS, name: string, status: string, collection: Collection) {
  if (!canAccess(auth.current(), 'admin')) throw new Error('Open a demo admin session to edit.')
  const activity = [entry(crypto.randomUUID(), name, status, { collection }), ...next.activity].slice(0, 200)
  const updated = { ...next, activity }
  try { localStorage.setItem(key, JSON.stringify(updated)) } catch { throw new Error('Could not save in this browser. Try removing large images or freeing local storage.') }
  data = updated
  notify()
}
export const blank = (status: string, order: number): Entry => entry(crypto.randomUUID(), '', status, { order })
export function save(collection: Collection, row: Entry) {
  row = { ...row, name: row.name.trim() }
  if (!row.name) throw new Error('Enter a name or title.')
  const rows = data[collection]
  if (['categories', 'services', 'blogCategories', 'posts', 'pages'].includes(collection)) {
    row.slug = slugify(text(row, 'slug') || row.name)
    if (!row.slug || rows.some((item) => item.id !== row.id && item.slug === row.slug)) throw new Error('Enter a unique URL slug.')
  }
  if (collection === 'categories') {
    let parent = text(row, 'parent')
    const seen = new Set([row.id])
    while (parent) {
      if (seen.has(parent)) throw new Error('A category cannot be a parent of itself or one of its ancestors.')
      seen.add(parent)
      parent = text(rows.find((item) => item.id === parent), 'parent')
    }
  }
  if (collection === 'services') {
    if (!data.categories.some((item) => item.id === row.category)) throw new Error('Choose a category.')
    let parent = text(row, 'parent')
    const seen = new Set([row.id])
    while (parent) {
      if (seen.has(parent)) throw new Error('A service cannot be its own ancestor.')
      seen.add(parent)
      const upper = rows.find((item) => item.id === parent)
      if (upper?.category !== row.category) throw new Error('The parent service must be in the same category.')
      parent = text(upper, 'parent')
    }
    if (rows.some((item) => item.parent === row.id && item.category !== row.category)) throw new Error('Move or detach child services before changing this category.')
  }
  if (collection === 'posts' && ['Published', 'Scheduled'].includes(row.status) && !text(row, 'body').trim()) throw new Error('Add article content before publishing.')
  if (collection === 'posts' && row.status === 'Scheduled' && !(Date.parse(text(row, 'schedule')) > Date.now())) throw new Error('Choose a future publication time.')
  if (collection === 'banners' && row.start && row.end && text(row, 'start') > text(row, 'end')) throw new Error('The end time must be after the start time.')
  for (const field of ['image', 'icon', 'favicon']) if (row[field] && !safeImage(text(row, field))) throw new Error('Use an uploaded image or a valid image URL.')
  if (row.link && !safeLink(text(row, 'link'))) throw new Error('Use a safe link such as https://example.com or #services.')
  const exists = rows.some((item) => item.id === row.id)
  commit({ ...data, [collection]: exists ? rows.map((item) => item.id === row.id ? row : item) : [...rows, row] }, row.name, exists ? 'Updated' : 'Created', collection)
}
export function remove(collection: Collection, row: Entry) {
  const referenced =
    collection === 'categories' && (data.categories.some((item) => item.parent === row.id) || data.services.some((item) => item.category === row.id) || data.professionals.some((item) => list(text(item, 'categories')).includes(row.id))) ||
    collection === 'services' && (data.services.some((item) => item.parent === row.id) || data.professionals.some((item) => list(text(item, 'services')).includes(row.id))) ||
    collection === 'blogCategories' && data.posts.some((item) => item.category === row.id) ||
    collection === 'professionals' && data.reviews.some((item) => item.professional === row.id)
  if (referenced) throw new Error('This record is in use. Remove its references or deactivate it instead.')
  commit({ ...data, [collection]: data[collection].filter((item) => item.id !== row.id) }, row.name, 'Deleted', collection)
}
export function reorder(collection: Collection, source: string, target: string) {
  if (source === target) return
  const rows = ordered(data[collection])
  const from = rows.findIndex((row) => row.id === source)
  const to = rows.findIndex((row) => row.id === target)
  if (from < 0 || to < 0) return
  const [row] = rows.splice(from, 1)
  rows.splice(to, 0, row)
  commit({ ...data, [collection]: rows.map((item, order) => ({ ...item, order })) }, row.name, 'Reordered', collection)
}
