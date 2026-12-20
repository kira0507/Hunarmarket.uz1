import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { blank, list, ordered, published, remove, reorder, save, text, useCMS } from './cms'
import type { CMS, Collection, Entry } from './cms'
import { Media, Prose } from './Content'
import { useProfile } from './Account'
import { auth, canAccess, demoCredentials } from './auth'
import { LanguageSelect, useLocale } from './i18n'

const icons = {
  leaf: 'M12 22v-9m0 4c0-7-4-10-10-10 0 6 4 10 10 10Zm0-4c0-6 4-10 10-10 0 6-4 10-10 10Z',
  dashboard: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m11-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm9 13v-2a4 4 0 0 0-3-4m-3-11a4 4 0 0 1 0 8',
  layers: 'm2 8 10-5 10 5-10 5-10-5Zm0 5 10 5 10-5M2 18l10 5 10-5',
  file: 'M6 2h8l4 4v16H6zM9 10h6m-6 4h6m-6 4h4',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2a18 18 0 0 1 0 20m0-20a18 18 0 0 0 0 20',
  shield: 'm12 22 5-3a8 8 0 0 0 4-7V5l-9-3-9 3v7a8 8 0 0 0 4 7zM9 12l2 2 4-4',
  chart: 'M3 3v18h18M8 16v-4m5 4V8m5 8V5',
  settings: 'M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M18.4 5.6l-2.1 2.1m-8.6 8.6-2.1 2.1M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
  plus: 'M12 5v14M5 12h14',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  external: 'M13 5h6v6m0-6-9 9m9-1v6H5V5h6',
  search: 'm21 21-4-4m1-6a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'm6 6 12 12M18 6 6 18',
  chevron: 'm6 9 6 6 6-6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  brief: 'M3 7h18v14H3zM8 7V3h8v4M3 13h18m-11 0v2h4v-2',
} as const
type Glyph = keyof typeof icons
function Icon({ name, className = 'size-5' }: { name: Glyph; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}><path d={icons[name]} /></svg>
}
type Field = [string, string, ('area' | 'rich' | 'image' | 'date' | 'number' | 'select' | 'multi')?, (Collection | string[])?]
type Schema = { title: string; item: string; statuses: string[]; fields: Field[]; sortable?: boolean; single?: boolean; readonly?: boolean }
const description: Field = ['description', 'Description', 'area']
const image: Field = ['image', 'Image', 'image']
const slug: Field = ['slug', 'URL slug']
const rich: Field = ['body', 'Content', 'rich']
const link: Field = ['link', 'Destination URL']
const fieldMap: Record<Collection, Schema> = {
  categories: { title: 'Service categories', item: 'category', statuses: ['Active', 'Inactive'], sortable: true, fields: [slug, description, ['parent', 'Parent category', 'select', 'categories'], image, ['icon', 'Icon', 'image']] },
  services: { title: 'Individual services', item: 'service', statuses: ['Active', 'Inactive'], sortable: true, fields: [slug, ['category', 'Category', 'select', 'categories'], ['parent', 'Parent service', 'select', 'services'], description, image] },
  professionals: { title: 'Professionals', item: 'professional', statuses: ['Pending', 'Verified', 'Rejected', 'Inactive', 'Reported'], fields: [['profession', 'Profession'], ['phone', 'Demo phone'], ['region', 'Region'], ['district', 'District'], ['categories', 'Categories', 'multi', 'categories'], ['services', 'Services', 'multi', 'services'], ['rating', 'Rating', 'number'], description, ['image', 'Profile image', 'image'], ['portfolio', 'Portfolio image URLs (comma separated)', 'area']] },
  posts: { title: 'Blog posts', item: 'post', statuses: ['Draft', 'Published', 'Scheduled', 'Archived'], fields: [slug, description, rich, ['description_uz', 'Description · Uzbek', 'area'], ['body_uz', 'Content · Uzbek', 'rich'], ['description_ru', 'Description · Russian', 'area'], ['body_ru', 'Content · Russian', 'rich'], ['name_uz', 'Title · Uzbek'], ['name_ru', 'Title · Russian'], ['name_en', 'Title · English'], ['image', 'Cover image', 'image'], ['category', 'Blog category', 'select', 'blogCategories'], ['tags', 'Tags (comma separated)'], ['seoTitle', 'SEO title'], ['seoDescription', 'SEO description', 'area'], ['schedule', 'Publish at (local time)', 'date']] },
  blogCategories: { title: 'Blog categories', item: 'blog category', statuses: ['Active', 'Inactive'], sortable: true, fields: [slug, description, ['name_uz', 'Name · Uzbek'], ['name_ru', 'Name · Russian'], ['name_en', 'Name · English']] },
  homepage: { title: 'Homepage', item: 'homepage', statuses: [], single: true, fields: [['heroTitle', 'Hero title'], ['heroAccent', 'Hero accent line'], ['description', 'Hero description', 'area'], ['image', 'Hero background', 'image'], ['cta', 'Main button label'], link, ['categories', 'Featured categories', 'multi', 'categories'], ['professionals', 'Featured professionals', 'multi', 'professionals'], ['posts', 'Featured posts', 'multi', 'posts'], ['sectionTitle', 'Additional section title'], rich] },
  pages: { title: 'Static pages', item: 'page', statuses: ['Draft', 'Published'], sortable: true, fields: [slug, description, rich, image] },
  faq: { title: 'FAQ', item: 'question', statuses: ['Active', 'Inactive'], sortable: true, fields: [['group', 'Group'], ['body', 'Answer', 'rich']] },
  banners: { title: 'Banners', item: 'banner', statuses: ['Active', 'Inactive'], sortable: true, fields: [description, image, ['cta', 'Button label'], link, ['placement', 'Placement', 'select', ['Homepage', 'Services', 'Category pages', 'Blog']], ['category', 'Specific category (optional)', 'select', 'categories'], ['start', 'Starts at', 'date'], ['end', 'Ends at', 'date']] },
  footer: { title: 'Footer', item: 'footer', statuses: [], single: true, fields: [description, ['phone', 'Phone'], ['email', 'Email'], ['socials', 'Social links (comma separated)'], ['nav', 'Navigation links (Label|URL, comma separated)'], ['copyright', 'Copyright text']] },
  users: { title: 'Users', item: 'user', statuses: ['Active', 'Suspended', 'Reported'], fields: [['email', 'Demo email'], ['phone', 'Demo phone'], ['roles', 'Roles', 'multi', ['customer', 'professional', 'landowner', 'farmer', 'seller', 'admin']], ['body', 'Activity / moderator notes', 'area']] },
  reviews: { title: 'Reviews & moderation', item: 'review or complaint', statuses: ['Visible', 'Hidden', 'Reported', 'Resolved'], fields: [['professional', 'Professional', 'select', 'professionals'], ['rating', 'Rating', 'number'], ['body', 'Review or complaint', 'area'], ['notes', 'Moderator notes', 'area']] },
  settings: { title: 'Settings', item: 'settings', statuses: [], single: true, fields: [['image', 'Logo', 'image'], ['favicon', 'Favicon', 'image'], ['language', 'Default language', 'select', ['uz', 'ru', 'en']], ['languages', 'Available languages', 'multi', ['uz', 'ru', 'en']], ['phone', 'Contact phone'], ['email', 'Contact email'], ['address', 'Address'], ['hours', 'Working hours'], ['socials', 'Social links (comma separated)'], ['seoTitle', 'Default SEO title'], ['seoDescription', 'Default SEO description', 'area']] },
  requests: { title: 'Service requests', item: 'request', statuses: ['Open', 'Completed'], readonly: true, fields: [] },
  listings: { title: 'Listings', item: 'listing', statuses: ['Active', 'Inactive'], readonly: true, fields: [] },
  activity: { title: 'Administrator activity', item: 'action', statuses: [], readonly: true, fields: [] },
}
type Section = Collection | 'dashboard' | 'analytics'
type NavItem = [string, Section, string?]
const nav: { label: string; icon: Glyph; target: Section; items?: NavItem[] }[] = [
  { label: 'Dashboard', icon: 'dashboard', target: 'dashboard' },
  { label: 'Professionals', icon: 'brief', target: 'professionals', items: [['All professionals', 'professionals'], ['Pending verification', 'professionals', 'Pending'], ['Reported profiles', 'professionals', 'Reported']] },
  { label: 'Service categories', icon: 'layers', target: 'categories', items: [['All categories', 'categories'], ['Individual services', 'services'], ['Add category', 'categories', 'new']] },
  { label: 'Blog', icon: 'file', target: 'posts', items: [['All posts', 'posts'], ['Create new post', 'posts', 'new'], ['Blog categories', 'blogCategories']] },
  { label: 'Website content', icon: 'globe', target: 'homepage', items: [['Homepage', 'homepage'], ['Static pages', 'pages'], ['FAQ', 'faq'], ['Banners', 'banners'], ['Footer', 'footer']] },
  { label: 'Users', icon: 'people', target: 'users', items: [['All users', 'users'], ['User roles', 'users', 'roles']] },
  { label: 'Reviews & moderation', icon: 'shield', target: 'reviews' },
  { label: 'Reports & analytics', icon: 'chart', target: 'analytics' },
  { label: 'Settings', icon: 'settings', target: 'settings', items: [['General settings', 'settings'], ['SEO settings', 'settings', 'seo'], ['Contact information', 'settings', 'contact'], ['Social media', 'settings', 'social']] },
]
const button = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#dfe6df] bg-white px-3.5 text-sm font-extrabold text-[#234333] hover:bg-[#eff4ed] disabled:cursor-not-allowed disabled:opacity-60'
const primary = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#184a35] px-4 text-sm font-extrabold text-white hover:bg-[#246044]'
const control = 'min-h-11 w-full min-w-0 rounded-lg border border-[#d9e4db] bg-white px-3 py-2 text-sm font-semibold text-[#19382a]'
const panel = 'min-w-0 rounded-xl border border-[#e0e8e1] bg-white shadow-[0_2px_8px_#1b342404]'
const muted = 'text-sm leading-relaxed font-semibold text-[#51675b]'
const base = import.meta.env.BASE_URL
const date = (value: string) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value))

function Badge({ value }: { value: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold ${['Pending', 'Scheduled', 'Open'].includes(value) ? 'bg-[#fff1d7] text-[#774800]' : ['Rejected', 'Reported', 'Deleted'].includes(value) ? 'bg-[#fbe9e7] text-[#923629]' : ['Inactive', 'Draft', 'Hidden', 'Archived', 'Suspended'].includes(value) ? 'bg-[#eef1f1] text-[#41564e]' : 'bg-[#e7f2e7] text-[#245c3d]'}`}><span className="size-1.5 rounded-full bg-current" />{value}</span>
}

function Dashboard({ data, go, analytics }: { data: CMS; go: (section: Section, mode?: string) => void; analytics: boolean }) {
  const pending = data.professionals.filter((r) => r.status === 'Pending')
  const reported = [...data.reviews, ...data.professionals].filter((r) => r.status === 'Reported')
  const stats: [string, number, Glyph, Section, string?][] = [
    ['Registered users', data.users.length, 'people', 'users'], ['Professionals', data.professionals.length, 'brief', 'professionals'], ['Service categories', data.categories.length, 'layers', 'categories'], ['Individual services', data.services.length, 'dashboard', 'services'],
    ['Published posts', data.posts.filter((row) => published(row)).length, 'file', 'posts'], ['Pending verifications', pending.length, 'shield', 'professionals', 'Pending'], ['Service requests', data.requests.length, 'clock', 'requests'], ['Active listings', data.listings.filter((r) => r.status === 'Active').length, 'globe', 'listings'],
  ]
  const [period, setPeriod] = useState(7)
  const days = Array.from({ length: period }, (_, i) => {
    const day = new Date(); day.setDate(day.getDate() - period + 1 + i)
    const count = (rows: Entry[]) => rows.filter((r) => new Date(r.created).toDateString() === day.toDateString()).length
    return { day, users: count(data.users), requests: count(data.requests) }
  })
  const max = Math.max(2, ...days.flatMap((d) => [d.users, d.requests]))
  const activities: [string, Entry[], Section, Glyph][] = [['Recent registrations', data.users, 'users', 'people'], ['Recently added professionals', data.professionals, 'professionals', 'brief'], ['Recent service requests', data.requests, 'requests', 'clock'], ['Latest blog posts', data.posts, 'posts', 'file'], ['Recent administrator actions', data.activity, 'activity', 'shield']]
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, glyph, target, mode], i) =>
      <button key={label} onClick={() => go(target, mode)} className={`${panel} group p-4 text-left hover:border-[#9db9a5]`}>
        <div className="mb-3 flex items-center justify-between gap-2"><span className={`grid size-9 place-items-center rounded-lg ${i === 5 ? 'bg-[#fff1d7] text-[#774800]' : 'bg-[#e9f3e9] text-[#2c6244]'}`}><Icon name={glyph} className="size-[18px]" /></span><Icon name="external" className="size-4 text-[#567465] group-hover:text-[#173d2b]" /></div>
        <div className="text-[27px] leading-none font-extrabold tracking-[-.045em] tabular-nums">{value}</div><div className={`mt-2 ${muted}`}>{label}</div>
      </button>)}</div>
    <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
      <section className={`${panel} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-lg font-extrabold">Platform activity</h2><p className={muted}>Registrations and service requests</p></div>
          <select aria-label="Activity date range" className={`${control} w-auto`} value={period} onChange={(e) => setPeriod(Number(e.target.value))}><option value="7">Last 7 days</option><option value="14">Last 14 days</option></select></div>
        <div role="img" aria-label={days.map((d) => `${date(d.day.toISOString())}: ${d.users} registrations, ${d.requests} requests`).join('; ')} className="mt-5 flex h-[172px] items-end gap-1 border-b border-[#e1e8e2] bg-[repeating-linear-gradient(to_top,transparent_0,transparent_41px,#e8eee8_42px,#e8eee8_43px)] px-2 sm:gap-3">{days.map((d) => <div key={d.day.toISOString()} className="flex h-full min-w-0 flex-1 items-end justify-center gap-[3px]"><div className="w-[35%] max-w-6 rounded-t bg-[#276044]" style={{ height: `${d.users / max * 90}%` }} /><div className="w-[35%] max-w-6 rounded-t bg-[#a8c8a7]" style={{ height: `${d.requests / max * 90}%` }} /></div>)}</div>
        <div className="mt-2 flex justify-between gap-1 text-xs font-bold text-[#51675b]">{days.filter((_, i) => period === 7 ? i % 2 === 0 : i % 4 === 0 || i === 13).map((d) => <span key={d.day.toISOString()}>{date(d.day.toISOString())}</span>)}</div>
        <div className={`mt-4 flex flex-wrap gap-4 ${muted}`}><span><i className="mr-2 inline-block size-2.5 rounded-full bg-[#276044]" />Registrations</span><span><i className="mr-2 inline-block size-2.5 rounded-full bg-[#a8c8a7]" />Requests</span></div>
      </section>
      <section className={`${panel} p-4 sm:p-5`}>
        <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-extrabold">Moderation queue</h2><Badge value={`${pending.length + reported.length} open`} /></div>
        <p className={`mt-1 ${muted}`}>Items that need your attention.</p>
        <div className="mt-4 space-y-2">{([['Professional verifications', pending.length, 'professionals', 'Pending'], ['Reported profiles', data.professionals.filter((r) => r.status === 'Reported').length, 'professionals', 'Reported'], ['Reported reviews', data.reviews.filter((r) => r.status === 'Reported').length, 'reviews', 'Reported']] as const).map(([label, count, target, mode]) => <button key={label} onClick={() => go(target, mode)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border border-[#e7ece6] px-3 text-left text-sm font-extrabold hover:bg-[#f3f7f1]"><span>{label}</span><span className="flex items-center gap-2">{count}<Icon name="arrow" className="size-4" /></span></button>)}</div>
      </section>
    </div>
    {!analytics && <div className="grid gap-5 lg:grid-cols-2">{activities.map(([label, rows, section, icon]) => <section key={label} className={`${panel} p-4 sm:p-5`}><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-extrabold">{label}</h2><button className={button} onClick={() => go(section)}>View all</button></div><div className="mt-2 divide-y divide-[#e8eee8]">{[...rows].sort((a, b) => b.created.localeCompare(a.created)).slice(0, 3).map((row) => <div key={row.id} className="flex min-h-14 items-center gap-3 py-2"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#edf4eb] text-pine"><Icon name={icon} className="size-4" /></span><span className="min-w-0 flex-1 text-sm font-bold break-words">{row.name}</span><span className={muted}>{date(row.created)}</span></div>)}{!rows.length && <p className={`py-5 ${muted}`}>No demo records yet.</p>}</div></section>)}</div>}
  </div>
}

function Upload({ label, value, update, report }: { label: string; value: string; update: (value: string) => void; report: (message: string) => void }) {
  return <div className="space-y-2"><label className="block text-sm font-extrabold">{label}<input className={`${control} mt-1`} value={value.startsWith('data:') ? '' : value} placeholder={value.startsWith('data:') ? 'Image uploaded locally' : 'https://…'} onChange={(e) => update(e.target.value)} /></label><div className="flex flex-wrap items-center gap-2">
    <input aria-label={`Upload ${label.toLowerCase()}`} className="min-h-11 w-full max-w-xs text-sm file:mr-2 file:min-h-11 file:rounded-lg file:border-0 file:bg-[#eaf2e7] file:px-3 file:font-bold" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => {
      const file = e.target.files?.[0]; if (!file) return
      if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 500_000) { report('Choose a JPG, PNG, WebP or GIF under 500 KB.'); return }
      const reader = new FileReader()
      reader.onload = () => update(String(reader.result))
      reader.onerror = () => report('The image could not be read.')
      reader.readAsDataURL(file)
    }} />{value && <button type="button" className={button} onClick={() => update('')}>Remove image</button>}</div><Media source={value} className="h-24 max-w-full rounded-lg object-contain" /></div>
}

function RichEditor({ label, value, update, report }: { label: string; value: string; update: (value: string) => void; report: (message: string) => void }) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [asset, setAsset] = useState(false)
  const [url, setUrl] = useState('')
  function insert(before: string, after = '', fallback = 'Text') {
    const start = input.current?.selectionStart ?? value.length
    const end = input.current?.selectionEnd ?? value.length
    update(value.slice(0, start) + before + (value.slice(start, end) || fallback) + after + value.slice(end))
    input.current?.focus()
  }
  return <div className="space-y-2"><p className="text-sm font-extrabold">{label}</p><div className="flex flex-wrap gap-1">{[['Heading', '\n## ', '\n'], ['Paragraph', '\n\n', '\n'], ['Bold', '**', '**'], ['Italic', '*', '*'], ['Bullets', '\n- ', '\n'], ['Numbered', '\n1. ', '\n'], ['Quote', '\n> ', '\n']].map(([name, start, end]) => <button key={name} type="button" className={button} onClick={() => insert(start, end)}>{name}</button>)}<button type="button" className={button} onClick={() => setAsset(!asset)} aria-expanded={asset}>Links & images</button></div>
    {asset && <div className="space-y-2 rounded-lg bg-[#f2f6ef] p-3"><Upload label="Image or link URL" value={url} update={setUrl} report={report} /><div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={!url || url.startsWith('data:')} onClick={() => { insert('[', `](${url})`, 'Link'); setAsset(false); setUrl('') }}>Insert link</button><button type="button" className={button} disabled={!url} onClick={() => { insert(`\n![`, `](${url})\n`, 'Image'); setAsset(false); setUrl('') }}>Insert image</button></div></div>}
    <textarea ref={input} className={`${control} min-h-32 font-mono`} aria-label={label} value={value} onChange={(e) => update(e.target.value)} />
  </div>
}

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { const el = dialog.current; el?.showModal(); return () => el?.close() }, [])
  return <dialog ref={dialog} aria-label={title} onCancel={(e) => { e.preventDefault(); close() }} className="m-auto max-h-[88dvh] w-[calc(100%-2rem)] max-w-3xl overflow-auto rounded-2xl border border-[#dde8df] bg-white p-0 text-ink shadow-xl backdrop:bg-[#10271d99]">
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#e3ebe2] bg-white px-5 py-3"><h2 className="text-xl font-extrabold">{title}</h2><button type="button" onClick={close} className={`${button} px-2.5`} aria-label="Close dialog"><Icon name="close" /></button></div><div className="p-5">{children}</div>
  </dialog>
}

function Editor({ kind, initial, data, close, saved, mode }: { kind: Collection; initial: Entry; data: CMS; close: () => void; saved: (s: string) => void; mode: string }) {
  const spec = fieldMap[kind]
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)
  const set = (key: string, val: string | number) => setDraft((row) => ({ ...row, [key]: val }))
  function submit(e: FormEvent) {
    e.preventDefault()
    try { save(kind, draft); saved(`${draft.name} saved.`); close() } catch (err) { setError((err as Error).message) }
  }
  const subset = kind === 'settings' && ['seo', 'contact', 'social'].includes(mode) ? spec.fields.filter(([key]) => ({ seo: ['seoTitle', 'seoDescription'], contact: ['phone', 'email', 'address', 'hours'], social: ['socials'] })[mode as 'contact' | 'seo' | 'social'].includes(key)) : spec.fields
  return <Modal title={spec.single ? spec.title : `${initial.name ? 'Edit' : 'Add'} ${spec.item}`} close={close}>
    <form onSubmit={submit} className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-[#fcebe8] p-3 text-sm font-bold text-[#8b3328]">{error}</p>}
      {preview && <article className="space-y-3 rounded-xl border border-[#dce8dd] bg-[#f4f7f2] p-4"><p className="text-sm font-extrabold text-pine">Public content preview</p><Media source={text(draft, 'image')} className="max-h-56 w-full rounded-lg object-cover" /><h3 className="text-2xl font-extrabold">{draft.name || 'Untitled'}</h3><p className={muted}>{text(draft, 'description')}</p><Prose value={text(draft, 'body')} />{draft.cta && <span className={primary}>{draft.cta}</span>}</article>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-extrabold">Name / title<input className={`${control} mt-1`} value={draft.name} onChange={(e) => set('name', e.target.value)} required maxLength={150} /></label>
        {spec.statuses.length > 0 && <label className="text-sm font-extrabold">Status<select className={`${control} mt-1`} value={draft.status} onChange={(e) => set('status', e.target.value)}>{spec.statuses.map((s) => <option key={s}>{s}</option>)}</select></label>}
        {spec.sortable && <label className="text-sm font-extrabold">Display order<input type="number" className={`${control} mt-1`} value={draft.order} onChange={(e) => set('order', Number(e.target.value))} /></label>}
      </div>
      {subset.map(([key, label, type, options]) => {
        const value = text(draft, key)
        const change = (val: string) => set(key, val)
        const choices = Array.isArray(options) ? options.map((name) => ({ id: name, name })) : options ? ordered(data[options]).filter((row) => row.id !== draft.id && (key !== 'parent' || kind !== 'services' || row.category === draft.category)) : []
        if (type === 'image') return <Upload key={key} label={label} value={value} update={change} report={setError} />
        if (type === 'rich') return <RichEditor key={key} label={label} value={value} update={change} report={setError} />
        if (type === 'multi') return <fieldset key={key} className="rounded-lg border border-[#dfe8df] p-2"><legend className="px-2 text-sm font-extrabold">{label}</legend><div className="grid max-h-40 overflow-auto sm:grid-cols-2">{choices.map((o) => <label key={o.id} className="flex min-h-11 items-center gap-2 px-2 text-sm font-semibold"><input type="checkbox" checked={list(value).includes(o.id)} onChange={(e) => change(e.target.checked ? [...list(value), o.id].join(', ') : list(value).filter((id) => id !== o.id).join(', '))} />{o.name}</label>)}</div></fieldset>
        return <label key={key} className="block text-sm font-extrabold">{label}{type === 'select' ? <select value={value} className={`${control} mt-1`} onChange={(e) => change(e.target.value)}><option value="">Choose…</option>{choices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select> : type === 'area' ? <textarea className={`${control} mt-1 min-h-24`} value={value} onChange={(e) => change(e.target.value)} /> : <input type={type === 'date' ? 'datetime-local' : type === 'number' ? 'number' : key === 'email' ? 'email' : 'text'} step={type === 'number' ? '0.1' : undefined} className={`${control} mt-1`} value={value} onChange={(e) => change(e.target.value)} />}</label>
      })}
      {kind === 'professionals' && <section className="space-y-2"><h3 className="text-sm font-extrabold">Portfolio and reviews</h3><div className="flex flex-wrap gap-2">{list(text(draft, 'portfolio')).map((url, i) => <Media key={i} source={url} className="h-20 rounded-lg object-cover" />)}</div>{data.reviews.filter((row) => row.professional === draft.id).map((row) => <p key={row.id} className={muted}>{row.rating}/5 · {row.name} · {row.status}</p>)}</section>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-[#e3ebe2] pt-4">
        {['posts', 'banners', 'pages', 'homepage'].includes(kind) && <button type="button" className={button} onClick={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Preview'}</button>}
        <button type="button" className={button} onClick={close}>Cancel</button><button className={primary}>Save changes</button>
      </div>
    </form>
  </Modal>
}

export default function Admin() {
  const data = useCMS()
  const { t } = useLocale()
  const access = canAccess(useProfile(), 'admin')
  const [entryError, setEntryError] = useState(false)
  const [section, setSection] = useState<Section>('dashboard')
  const [expanded, setExpanded] = useState<string[]>([])
  const [mobile, setMobile] = useState(false)
  const [mode, setMode] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [region, setRegion] = useState('')
  const [district, setDistrict] = useState('')
  const [role, setRole] = useState('')
  const [since, setSince] = useState('')
  const [sort, setSort] = useState('order')
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState('')
  const [edit, setEdit] = useState<Entry | null>(null)
  const [del, setDel] = useState<Entry | null>(null)
  const dragging = useRef('')
  const spec = section !== 'dashboard' && section !== 'analytics' ? fieldMap[section] : null
  const title = section === 'dashboard' ? 'Dashboard overview' : section === 'analytics' ? 'Reports & analytics' : mode === 'roles' ? 'User roles' : ['Pending', 'Reported'].includes(mode) ? (mode === 'Pending' ? 'Pending verification' : 'Reported content') : spec?.title || ''
  useEffect(() => { document.title = `${t('Admin panel')} · HunarMarket` }, [t])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 5000); return () => window.clearTimeout(timer) }, [notice])
  function go(target: Section, next = '') {
    setSection(target); setMode(next); setStatus(['Pending', 'Reported'].includes(next) ? next : ''); setQuery(''); setCategory(''); setRegion(''); setDistrict(''); setRole(''); setSince(''); setPage(1); setSort('order'); setMobile(false); setEdit(null)
    const navGroup = nav.find((group) => group.target === target || group.items?.some(([, destination]) => destination === target))
    if (navGroup?.items) setExpanded((prev) => prev.includes(navGroup.label) ? prev : [...prev, navGroup.label])
    if (next === 'new' && target !== 'dashboard' && target !== 'analytics') setEdit(blank(fieldMap[target].statuses[0], data[target].length))
    window.scrollTo({ top: 0 })
  }
  const rows = spec ? data[section as Collection] : []
  const viewRows = rows.filter((row) => {
    const matches = [row.name, row.profession, row.email, row.phone, row.slug, row.description, row.group, row.roles].some((v) => String(v || '').toLowerCase().includes(query.trim().toLowerCase()))
    return matches && (!status || row.status === status) && (!category || row.category === category || list(text(row, 'categories')).includes(category)) && (!region || row.region === region) && (!district || row.district === district) && (!role || list(text(row, 'roles')).includes(role)) && (!since || row.created.slice(0, 10) >= since)
  }).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'recent' ? b.created.localeCompare(a.created) : a.order - b.order || a.name.localeCompare(b.name))
  const pageSize = 8
  const pages = Math.max(1, Math.ceil(viewRows.length / pageSize))
  const current = Math.min(page, pages)
  const allowReorder = Boolean(spec?.sortable && sort === 'order' && !query && !status && !category)
  const move = (from: string, to: string) => { try { reorder(section as Collection, from, to); setNotice('Display order saved.') } catch (err) { setNotice((err as Error).message) } }
  const publicUrl = base
  if (!access) return <main className="grid min-h-dvh place-items-center bg-[#f2f6f0] p-5"><section className={`${panel} w-full max-w-lg p-6 sm:p-10`}><div className="flex items-center justify-between gap-3"><span className="grid size-12 place-items-center rounded-xl bg-pine text-[#e0f2a8]"><Icon name="leaf" /></span><LanguageSelect /></div><p className="mt-6 text-sm font-extrabold tracking-[.12em] text-[#347450]">{t('Admin panel')}</p><h1 className="mt-2 text-4xl font-extrabold tracking-[-.06em]">{t('Content workspace')}</h1><p className={`mt-3 ${muted}`}>{t('Open a demo administrator session to manage sample content. Changes stay in this browser. This preview is not production authentication.')}</p><div className="mt-6 flex flex-wrap gap-2"><button className={primary} onClick={async () => { setEntryError(false); try { await auth.login(demoCredentials.email, demoCredentials.password, false) } catch { setEntryError(true) } }}>{t('Enter admin demo')}<Icon name="arrow" className="size-4" /></button><a className={button} href={publicUrl}>{t('View website')}</a></div>{entryError && <p role="alert" className="mt-3 text-sm font-bold text-[#8b3328]">{t('This browser could not complete the request. Try again.')}</p>}</section></main>

  return <div className="min-h-dvh bg-[#f4f7f3] text-[#183429] lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
    <aside className={`${mobile ? 'block' : 'hidden'} border-r border-[#e0e9df] bg-white lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-auto`}>
      <div className="flex min-h-[76px] items-center gap-3 border-b border-[#e6ede5] px-4"><span className="grid size-10 place-items-center rounded-xl bg-pine text-[#e0f2a8]"><Icon name="leaf" /></span><div><p className="text-lg leading-tight font-extrabold tracking-[-.04em]">HunarMarket</p><p className={muted}>Admin workspace</p></div><button onClick={() => setMobile(false)} aria-label="Close navigation" className={`${button} ml-auto px-2 lg:hidden`}><Icon name="close" /></button></div>
      <nav className="space-y-0.5 p-3" aria-label="Admin navigation">
        <p className="px-3 pt-2 pb-1 text-sm font-extrabold text-[#567064]">WORKSPACE</p>
        {nav.map((group) => {
          const selected = section === group.target || group.items?.some(([, target]) => section === target)
          const open = expanded.includes(group.label)
          return <div key={group.label}><button type="button" onClick={() => group.items ? setExpanded(open ? expanded.filter((s) => s !== group.label) : [...expanded, group.label]) : go(group.target)} aria-expanded={group.items ? open : undefined} aria-current={selected && !group.items ? 'page' : undefined} className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-extrabold ${selected ? 'bg-[#e6f1e6] text-[#195537]' : 'text-[#385548] hover:bg-[#f1f5ef]'}`}><Icon name={group.icon} className="size-[18px] shrink-0" /><span className="flex-1">{group.label}</span>{group.items && <Icon name="chevron" className={`size-4 ${open ? 'rotate-180' : ''}`} />}</button>
            {open && group.items && <div className="ml-5 border-l border-[#e0e9df] pl-2">{group.items.map(([name, target, option = '']) => <button key={name} aria-current={section === target && mode === option ? 'page' : undefined} onClick={() => go(target, option)} className={`block min-h-11 w-full rounded-lg px-3 text-left text-sm font-bold hover:bg-[#eff5ee] ${section === target && mode === option ? 'bg-[#eff5ee] text-[#195537]' : 'text-[#435e50]'}`}>{name}</button>)}</div>}
          </div>
        })}
      </nav>
      <div className="mx-3 mt-3 rounded-xl border border-[#e1eae0] bg-[#f6f9f4] p-3"><p className="text-sm font-extrabold">{t('Demo administrator')}</p><p className={muted}>{t('Browser-local access')}</p><button className={`${button} mt-2 w-full`} onClick={() => { auth.logout(); go('dashboard') }}>{t('Exit demo')}</button></div>
    </aside>
    <div className="min-w-0">
      <header className="flex min-h-[76px] flex-wrap items-center justify-between gap-2 border-b border-[#e0e9df] bg-white px-4 py-2 sm:px-7">
        <div className="flex items-center gap-2"><button className={`${button} px-2.5 lg:hidden`} aria-expanded={mobile} onClick={() => setMobile(!mobile)} aria-label="Admin navigation"><Icon name="menu" /></button><span className={muted}>Workspace</span><span aria-hidden="true" className="text-[#557265]">/</span><span className="text-sm font-extrabold">{section === 'dashboard' ? 'Dashboard' : title}</span></div>
        <div className="flex flex-wrap gap-2"><LanguageSelect /><a href={publicUrl} className={button}>{t('View website')}<Icon name="external" className="size-4" /></a></div>
      </header>
      <main className="mx-auto max-w-[1550px] p-4 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[#dce9da] bg-[#eaf3e8] px-3 py-2 text-sm text-[#28533a]"><span className="rounded bg-white px-2 py-0.5 text-xs font-extrabold">DEMO MODE</span><span className="font-bold">Sample data · Edits are saved only in this browser.</span></div>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 text-xs font-extrabold tracking-[.16em] text-[#367351]">{spec ? 'CONTENT STUDIO' : 'MARKETPLACE ADMINISTRATION'}</p><h1 className="text-[clamp(1.75rem,4vw,2.6rem)] leading-tight font-extrabold tracking-[-.055em]">{title}</h1><p className={`mt-1 ${muted}`}>{section === 'dashboard' ? 'Manage marketplace activity and website content from one place.' : section === 'analytics' ? 'Explore activity based on the records in this demo.' : `View and ${spec?.readonly ? 'track' : 'manage'} ${spec?.title.toLowerCase()} in this workspace.`}</p></div>
          {section === 'dashboard' ? <button className={primary} onClick={() => go('categories', 'new')}><Icon name="plus" className="size-4" />Add category</button> : spec && !spec.readonly && !spec.single && <button className={primary} onClick={() => setEdit({ ...blank(spec.statuses[0], rows.length), ...(section === 'services' && category ? { category } : {}) })}><Icon name="plus" className="size-4" />Add {spec.item}</button>}
        </div>
        {!spec ? <Dashboard data={data} go={go} analytics={section === 'analytics'} /> : spec.single ? <section className={`${panel} p-5`}><h2 className="text-lg font-extrabold">{rows[0].name}</h2><p className={`mb-4 ${muted}`}>Edits are reflected on the public preview in this browser.</p><button className={primary} onClick={() => setEdit(rows[0])}>Edit {mode ? title.toLowerCase() : spec.item}</button></section> : (
          <section className={panel}>
            <div className="flex flex-wrap items-center gap-2 border-b border-[#e6ede5] p-4">
              <label className="relative min-w-0 flex-1 sm:min-w-40"><span className="sr-only">Search records</span><Icon name="search" className="pointer-events-none absolute top-3 left-3 size-5 text-[#506e5f]" /><input placeholder="Search records…" className={`${control} pl-10`} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} /></label>
              {!!spec.statuses.length && <select aria-label="Filter status" className={`${control} w-auto max-w-full`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option>{spec.statuses.map((s) => <option key={s}>{s}</option>)}</select>}
              {['services', 'professionals', 'posts'].includes(section) && <select aria-label="Filter category" className={`${control} w-auto max-w-full`} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}><option value="">All categories</option>{ordered(section === 'posts' ? data.blogCategories : data.categories).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>}
              {section === 'professionals' && ([['Region', region, setRegion], ['District', district, setDistrict]] as const).map(([label, value, setter]) => <select key={label} aria-label={`Filter ${label.toLowerCase()}`} className={`${control} w-auto max-w-full`} value={value} onChange={(e) => { setter(e.target.value); setPage(1) }}><option value="">All {label.toLowerCase()}s</option>{[...new Set(rows.map((r) => text(r, label.toLowerCase())).filter(Boolean))].sort().map((o) => <option key={o}>{o}</option>)}</select>)}
              {section === 'users' && <><select aria-label="Filter role" className={`${control} w-auto max-w-full`} value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }}><option value="">All roles</option>{['customer', 'professional', 'landowner', 'farmer', 'seller', 'admin'].map((o) => <option key={o}>{o}</option>)}</select><input aria-label="Registered on or after" className={`${control} w-auto`} type="date" value={since} onChange={(e) => { setSince(e.target.value); setPage(1) }} /></>}
              <select aria-label="Sort records" className={`${control} w-auto`} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}><option value="order">Display order</option><option value="name">Name A–Z</option><option value="recent">Newest first</option></select>
            </div>
            {allowReorder && <p className={`border-b border-[#e6ede5] px-4 py-2 ${muted}`}>Drag a row or use its arrow buttons to change the display order.</p>}
            {viewRows.length ? <div className="divide-y divide-[#e8eee8]">{viewRows.slice((current - 1) * pageSize, current * pageSize).map((row, i) => {
              const index = (current - 1) * pageSize + i
              const detail = section === 'categories' ? `${data.professionals.filter((p) => list(text(p, 'categories')).includes(row.id)).length} professionals · ${data.services.filter((s) => s.category === row.id).length} services${row.parent ? ` · ${text(data.categories.find((r) => r.id === row.parent), 'name')}` : ''}` : section === 'services' ? text(data.categories.find((r) => r.id === row.category), 'name') : text(row, 'profession') || text(row, 'roles') || text(row, 'group') || date(row.created)
              return <div key={row.id} draggable={allowReorder} onDragStart={(e) => { dragging.current = row.id; e.dataTransfer.setData('text/plain', row.id) }} onDragOver={(e) => { if (allowReorder) e.preventDefault() }} onDrop={(e) => { e.preventDefault(); if (allowReorder) move(dragging.current, row.id) }} className="flex flex-wrap items-center gap-2.5 px-4 py-3 sm:flex-nowrap">
                <div className="flex min-w-0 flex-[1_1_10rem] items-center gap-2"><Media source={text(row, 'icon') || text(row, 'image')} className="size-9 shrink-0 rounded-lg object-cover" /><div className="min-w-0"><p className="text-sm font-extrabold break-words">{row.name}</p><p className={`${muted} break-words`}>{detail}</p></div></div>
                <Badge value={section === 'posts' && row.status === 'Scheduled' && published(row) ? 'Published' : row.status} />
                <div className="flex flex-wrap gap-1 sm:ml-2">{allowReorder && <><button className={`${button} min-w-11 px-2`} aria-label={`Move ${row.name} up`} disabled={index === 0} onClick={() => move(row.id, viewRows[index - 1].id)}>↑</button><button className={`${button} min-w-11 px-2`} aria-label={`Move ${row.name} down`} disabled={index === viewRows.length - 1} onClick={() => move(row.id, viewRows[index + 1].id)}>↓</button></>}
                  {section === 'categories' && <button className={button} onClick={() => { go('services'); setCategory(row.id); setEdit({ ...blank('Active', data.services.length), category: row.id }) }}>Add service</button>}
                  {!spec.readonly && <><button className={button} aria-label={`Edit ${row.name}`} onClick={() => setEdit(row)}>Edit</button><button className={button} aria-label={`Delete ${row.name}`} onClick={() => setDel(row)}>Delete</button></>}
                </div>
              </div>
            })}</div> : <div className="grid justify-items-center gap-2 p-10 text-center"><Icon name="file" /><p className="font-extrabold">No matching records</p><p className={muted}>Adjust the filters or add a record to get started.</p></div>}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6ede5] px-4 py-3"><p className={muted}>{viewRows.length} {viewRows.length === 1 ? 'record' : 'records'} · Page {current} of {pages}</p><div className="flex gap-1.5"><button className={button} disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button><button className={button} disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</button></div></div>
          </section>
        )}
      </main>
    </div>
    {edit && spec && <Editor key={edit.id} kind={section as Collection} data={data} initial={edit} mode={mode} close={() => setEdit(null)} saved={setNotice} />}
    {del && <Modal title="Delete record?" close={() => setDel(null)}><p className={muted}>Delete “{del.name}” from this demo? This action cannot be undone.</p><div className="mt-5 flex justify-end gap-2"><button className={button} onClick={() => setDel(null)}>Cancel</button><button className="min-h-11 rounded-lg bg-[#8a3227] px-4 text-sm font-extrabold text-white" onClick={() => { try { remove(section as Collection, del); setNotice(`${del.name} deleted.`) } catch (err) { setNotice((err as Error).message) } setDel(null) }}>Delete record</button></div></Modal>}
    {notice && <div role="status" className="fixed right-4 bottom-4 left-4 z-20 ml-auto w-fit max-w-[calc(100%-2rem)] rounded-xl bg-pine px-4 py-3 text-sm font-bold text-white shadow-lg">{notice}</div>}
  </div>
}
