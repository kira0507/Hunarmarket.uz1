import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Admin from './Admin'
import { activeCategories, list, localized, ordered, published, safeImage, safeLink, text, useCMS } from './cms'
import type { Entry } from './cms'
import { Media, Prose } from './Content'
import { Account, useProfile, type AccountView } from './Account'
import { accountHref } from './auth'
import { I18n, LanguageSelect, useLocale, type Language } from './i18n'

const paths = {
  sprout: 'M12 22v-9m0 4c0-7-4-10-10-10 0 6 4 10 10 10Zm0-4c0-6 4-10 10-10 0 6-4 10-10 10Z',
  tools: 'M14.7 6.3a4 4 0 0 0-5.3 5.3L4 17a2 2 0 0 0 3 3l5.4-5.4a4 4 0 0 0 5.3-5.3l-2.3 2.3-3-3 2.3-2.3ZM15.5 15.5l4 4m-2-14 1-1 2 2-1 1',
  land: 'm2 18 10 4 10-4M2 13l10 4 10-4M2 8l10-4 10 4-10 4-10-4Z',
  bag: 'M4 8h16l1 13H3L4 8Zm4 2V7a4 4 0 0 1 8 0v3',
  search: 'm21 21-4.4-4.4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  up: 'M6 18 18 6M7 6h11v11',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2a18 18 0 0 1 0 20m0-20a18 18 0 0 0 0 20',
  chevron: 'm6 9 6 6 6-6',
  pin: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'm6 6 12 12M18 6 6 18',
} as const

type IconName = keyof typeof paths
type View = 'home' | 'services' | 'land' | 'shop' | 'blog' | 'about' | 'search' | 'page' | 'professionals' | AccountView

const catalog = [
  { id: 'services', icon: 'tools', color: 'bg-[#e3ede4] text-[#28543c]', art: 'text-[#28543c]', pattern: 'M78 133 145 66m-54-5 16-16 16 16-5 15 68 68a13 13 0 0 1-18 18l-68-68-15 5-16-16zM158 73l17-17 21 5-15 15 5 13 14 4 14-14 4 20-17 17-21-3-67 67a12 12 0 0 1-17-17l67-67z' },
  { id: 'land', icon: 'land', color: 'bg-[#f3e9d1] text-[#73521c]', art: 'text-[#73521c]', pattern: 'm62 112 73-42 81 44-75 44zM62 132l79 46 75-44m-154 18 79 46 75-44M95 131l75-42m-52 55 75-42M134 70V39m0 21c-19 0-25-13-25-21 17 0 25 10 25 21Zm0-8c2-16 13-23 28-23-1 12-11 23-28 23Z' },
  { id: 'shop', icon: 'bag', color: 'bg-[#e9e9f4] text-[#51436d]', art: 'text-[#51436d]', pattern: 'M89 95h105l10 90H79l10-90Zm24 9V79a28 28 0 1 1 56 0v25m-27 58v-33m0 18c-16 0-22-9-22-17 13 0 22 5 22 17Zm0-8c2-13 11-20 23-20-1 13-9 20-23 20Z' },
] as const

const copy = {
  uz: {
    home: 'Bosh sahifa', blog: 'Blog', about: 'Biz haqimizda', login: 'Kirish', menu: 'Menyu', lang: 'Til',
    tag: 'O‘ZBEKISTON UCHUN MARKETPLEYS', title: ['Hunar, yer va savdo.', 'Bir joyda.'],
    intro: 'Ishonchli ustani toping, dehqonchilik uchun yer izlang yoki xo‘jaligingiz uchun kerakli mahsulotlarni tanlang.',
    prompt: 'Santexnik, yer yoki urug‘ qidiring', search: 'Qidirish', place: 'Farg‘ona vodiysi, O‘zbekiston',
    section: 'UCH YO‘NALISH · BIR PLATFORMADA', heading: 'Kerakli bo‘limni tanlang',
    sectionText: 'Uy, yer va xo‘jalik uchun kerakli imkoniyatlar bir platformada.',
    names: ['Xizmatlar', 'Qishloq xo‘jaligi', 'AgroShop'],
    descriptions: ['Uy ta’miridan kundalik yumushlargacha — kerakli ustani toping.', 'Dehqonchilik uchun yer toping yoki bo‘sh yeringizni ijaraga bering.', 'Urug‘lar, ko‘chatlar, asbob-uskunalar va boshqa agro mahsulotlar.'],
    actions: ['Xizmatlarni ko‘rish', 'Yerlarni ko‘rish', 'AgroShop’ni ochish'],
    categories: [['Santexnik', 'Elektrik', 'Ta’mirlash', 'Bog‘ ishlari'], ['Qishloq xo‘jaligi yeri', 'Bog‘', 'Issiqxona', 'Tomorqa'], ['Urug‘lar', 'Ko‘chatlar', 'Sug‘orish', 'Asbob-uskunalar']],
    preview: 'Dizayn namoyishi', empty: 'Hozircha e’lonlar yo‘q.', emptyNote: 'Bu dizayn namoyishi. Haqiqiy e’lonlar ulanmagan.',
    results: 'Qidiruv natijalari', all: 'Hammasi', close: 'Yopish', signIn: 'Bu dizayn namoyishida hisobga kirish ulanmagan.',
    footer: 'Mahalliy hunar va xo‘jalik uchun.', blogText: 'Ta’mirlash, bog‘dorchilik va dehqonchilik bo‘yicha maqolalar shu yerda chiqadi.',
  },
  ru: {
    home: 'Главная', blog: 'Блог', about: 'О нас', login: 'Войти', menu: 'Меню', lang: 'Язык',
    tag: 'МАРКЕТПЛЕЙС ДЛЯ УЗБЕКИСТАНА', title: ['Мастера, земля и товары.', 'В одном месте.'],
    intro: 'Найдите мастера, подберите участок для земледелия или выберите товары для своего хозяйства.',
    prompt: 'Найти сантехника, землю или семена', search: 'Найти', place: 'Ферганская долина, Узбекистан',
    section: 'ТРИ НАПРАВЛЕНИЯ · ОДНА ПЛАТФОРМА', heading: 'Выберите нужный раздел',
    sectionText: 'Всё необходимое для дома, участка и хозяйства.',
    names: ['Услуги', 'Сельское хозяйство', 'AgroShop'],
    descriptions: ['От ремонта до повседневных задач — найдите подходящего мастера.', 'Найдите землю для земледелия или сдайте свободный участок в аренду.', 'Семена, саженцы, инструменты и другие товары для хозяйства.'],
    actions: ['Смотреть услуги', 'Смотреть участки', 'Открыть AgroShop'],
    categories: [['Сантехник', 'Электрик', 'Ремонт', 'Садовые работы'], ['Сельхозземля', 'Сад', 'Теплица', 'Приусадебный участок'], ['Семена', 'Саженцы', 'Полив', 'Инструменты']],
    preview: 'Дизайн-превью', empty: 'Пока нет объявлений.', emptyNote: 'Это дизайн-превью. Реальные объявления не подключены.',
    results: 'Результаты поиска', all: 'Все', close: 'Закрыть', signIn: 'В дизайн-превью вход в аккаунт не подключён.',
    footer: 'Для местных мастеров и хозяйств.', blogText: 'Здесь будут статьи о ремонте, садоводстве и земледелии.',
  },
  en: {
    home: 'Home', blog: 'Blog', about: 'About us', login: 'Sign in', menu: 'Menu', lang: 'Language',
    tag: 'A MARKETPLACE FOR UZBEKISTAN', title: ['Skills, land and trade.', 'All in one place.'],
    intro: 'Find a trusted professional, look for farmland, or discover the essentials for your farm and garden.',
    prompt: 'Search for a plumber, land or seeds', search: 'Search', place: 'Fergana Valley, Uzbekistan',
    section: 'THREE MARKETPLACES · ONE PLATFORM', heading: 'Find what you need',
    sectionText: 'Everything for your home, land and farm on one platform.',
    names: ['Services', 'Agriculture', 'AgroShop'],
    descriptions: ['From home repairs to everyday jobs, find the right local professional.', 'Find land to farm or rent out an unused plot.', 'Shop for seeds, saplings, tools and other farming essentials.'],
    actions: ['Explore services', 'Explore land', 'Open AgroShop'],
    categories: [['Plumbing', 'Electrical', 'Repairs', 'Gardening'], ['Farmland', 'Orchard', 'Greenhouse', 'Garden plot'], ['Seeds', 'Saplings', 'Irrigation', 'Tools']],
    preview: 'Design preview', empty: 'No listings yet.', emptyNote: 'This is a design preview. Live listings are not connected.',
    results: 'Search results', all: 'All', close: 'Close', signIn: 'Account sign-in is not connected in this design preview.',
    footer: 'For local trades and farms.', blogText: 'Articles on repairs, gardening and farming will appear here.',
  },
}

function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

const isView = (value: string): value is View => ['home', 'services', 'land', 'shop', 'blog', 'about', 'search', 'page', 'professionals', 'login', 'register', 'forgot-password', 'account'].includes(value)
const getView = (): View => {
  const hash = window.location.hash.slice(1).split('/')[0]
  if (hash === 'page') return 'page'
  return isView(hash) ? hash : 'home'
}
const shell = 'mx-auto w-full max-w-[1512px] px-5 sm:px-8 lg:px-[4.45%]'
const cmsCard = 'min-w-0 rounded-[20px] border border-[#dce8dc] bg-white p-5 text-sm leading-relaxed font-semibold text-[#40594a] shadow-[0_3px_12px_#163c2c08]'
const cmsHeading = 'mb-3 text-2xl font-extrabold tracking-[-.04em] text-ink'

export default function App() {
  const base = import.meta.env.BASE_URL
  const path = window.location.pathname.replace(/\/+$/, '')
  return <I18n>{path.endsWith('/admin') || path === `${base}admin` ? <Admin /> : <PublicSite />}</I18n>
}

function PublicSite() {
  const data = useCMS()
  const settings = data.settings[0]
  const home = data.homepage[0]
  const footer = data.footer[0]
  const { lang, t: tr } = useLocale()
  const user = useProfile()
  const content = (row: Entry | undefined, field: string, neutral = false) => localized(row, field, lang, neutral)
  const [view, setView] = useState<View>(getView)
  const [detail, setDetail] = useState(() => window.location.hash.split('/')[1] || '')
  const [now, setNow] = useState(Date.now)
  const [menu, setMenu] = useState(false)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState('')
  const [filter, setFilter] = useState('')
  const [imageFailed, setImageFailed] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const t = copy[lang]
  const name = settings.name || 'HunarMarket'
  const categoryRows = activeCategories(data.categories)
  const postRows = ordered(data.posts).filter((row) => published(row, now))
  const post = view === 'blog' ? postRows.find((row) => row.slug === detail) : undefined
  const page = data.pages.find((row) => row.slug === (view === 'about' ? 'about' : detail) && row.status === 'Published')
  const professionals = data.professionals.filter((row) => row.status === 'Verified')
  const professional = view === 'professionals' ? professionals.find((row) => row.id === detail) : undefined
  const categoryRow = categoryRows.find((row) => row.slug === detail)
  const serviceRows = ordered(data.services).filter((row) => {
    const seen = new Set<string>()
    let item: Entry | undefined = row
    while (item) {
      if (item.status !== 'Active' || seen.has(item.id)) return false
      seen.add(item.id)
      if (!item.parent) return categoryRows.some((cat) => cat.id === row.category)
      item = data.services.find((r) => r.id === item?.parent)
    }
    return false
  })
  const heroImage = safeImage(text(home, 'image')) || `${import.meta.env.BASE_URL}images/fargona-farm.webp`
  const bannerPlacement = view === 'home' ? 'Homepage' : view === 'services' ? (categoryRow ? 'Category pages' : 'Services') : view === 'blog' ? 'Blog' : ''
  const banners = ordered(data.banners).filter((row) => row.status === 'Active' && row.placement === bannerPlacement && (!row.category || row.category === categoryRow?.id || bannerPlacement !== 'Category pages') && (!row.start || Date.parse(text(row, 'start')) <= now) && (!row.end || Date.parse(text(row, 'end')) >= now))
  const links = [{ id: 'home', name: t.home }, ...catalog.map((item, index) => ({ id: item.id, name: t.names[index] })), { id: 'professionals', name: tr('Professionals') }, { id: 'blog', name: t.blog }, { id: 'about', name: t.about }]
  const active = catalog.findIndex((item) => item.id === view)
  const authView = view === 'login' || view === 'register' || view === 'forgot-password' || view === 'account' ? view : null
  const pageTitle = post ? content(post, 'name') : view === 'page' ? content(page, 'name') || tr('Page not found') : view === 'professionals' ? professional?.name || tr(detail ? 'Profile not found' : 'Professionals') : categoryRow && view === 'services' ? content(categoryRow, 'name') : active >= 0 ? t.names[active] : view === 'search' ? t.results : view === 'blog' ? t.blog : t.about
  const matching = result ? [...categoryRows, ...serviceRows].filter((row) => ['uz', 'ru', 'en'].some((code) => ['name', 'description'].some((field) => localized(row, field, code as Language).toLocaleLowerCase().includes(result.toLocaleLowerCase())))) : []

  useEffect(() => setFilter(''), [lang])

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(tick)
  }, [])

  useEffect(() => {
    const change = () => {
      setView(getView())
      setDetail(window.location.hash.split('/')[1] || '')
      setMenu(false)
      setFilter('')
      window.scrollTo({ top: 0 })
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    if (!['login', 'register', 'forgot-password', 'account'].includes(view)) document.title = localized(post, 'seoTitle', lang) || (view === 'home' ? localized(settings, 'seoTitle', lang) || name + ' — ' + t.title.join(' ') : pageTitle + ' | ' + name)
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.append(meta) }
    meta.content = localized(post, 'seoDescription', lang) || localized(settings, 'seoDescription', lang) || t.intro
    const favicon = safeImage(text(settings, 'favicon'))
    if (favicon) {
      let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
      if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.append(icon) }
      icon.href = favicon
    }
  }, [lang, name, pageTitle, post, settings, t, view])

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResult(query.trim())
    setFilter('')
    if (view !== 'search') window.location.hash = 'search'
  }

  function searchBox(inHero = false) {
    return (
      <form onSubmit={search} role="search" className={`flex min-w-0 items-center gap-2 rounded-[13px] bg-white p-1.5 text-ink ${inHero ? 'max-w-[496px] shadow-lg' : 'max-w-xl border border-[#dce5dc]'}`}>
        <Icon name="search" className="ml-2.5 size-5 shrink-0 text-[#476254]" />
        <input aria-label={t.prompt} placeholder={t.prompt} value={query} onChange={(event) => setQuery(event.target.value)} required className="h-11 min-w-0 flex-1 rounded px-1 text-sm font-semibold placeholder:text-[#506359]" />
        <button className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[8px] bg-[#d9ec9a] px-3 text-sm font-extrabold text-[#22361f] hover:bg-[#cbe481] sm:px-5">{t.search}<Icon name="arrow" className="hidden size-4 sm:block" /></button>
      </form>
    )
  }

  return (
    <>
      <header className="relative z-10 border-b border-[#e7ebe3] bg-paper">
        <div className={`${shell} flex min-h-[77px] items-center justify-between gap-3`}>
          <a href="#home" onClick={() => setMenu(false)} className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg text-[21px] font-extrabold tracking-[-.065em] sm:text-[24px]">
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-[12px] bg-pine text-[#dbed9e]">{settings.image ? <Media source={text(settings, 'image')} className="size-10 object-cover" /> : <Icon name="sprout" className="size-[22px]" />}</span>
            <span className="max-w-[115px] truncate sm:max-w-[240px]">{name === 'HunarMarket' ? <>Hunar<span className="text-[#385d45]">Market</span></> : name}</span>
          </a>
          <nav aria-label={t.menu} className="hidden items-center gap-0.5 min-[1370px]:flex">
            {links.map((link) => <a key={link.id} href={`#${link.id}`} aria-current={view === link.id ? 'page' : undefined} className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm font-bold hover:bg-[#edf0e8] ${view === link.id ? 'bg-[#e8eee0] text-pine' : 'text-[#45564d]'}`}>{link.name}</a>)}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <LanguageSelect className="w-[5.25rem] sm:w-auto" />
            <a href={user ? accountHref(user) : '#login'} aria-label={user ? tr('Your account') : t.login} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] bg-pine px-2 text-sm font-extrabold text-white hover:bg-[#24533b] sm:px-4"><Icon name="user" className="size-[16px]" /><span className="hidden sm:inline">{user ? tr('Your account') : t.login}</span></a>
            <button onClick={() => setMenu(!menu)} aria-label={menu ? t.close : t.menu} aria-expanded={menu} aria-controls="mobile-nav" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-[#edf0e8] min-[1370px]:hidden"><Icon name={menu ? 'close' : 'menu'} /></button>
          </div>
        </div>
        <nav id="mobile-nav" aria-label={t.menu} hidden={!menu} className="absolute inset-x-0 top-full border-b border-[#e0eada] bg-paper px-5 py-3 shadow-lg min-[1370px]:hidden">
          {links.map((link) => <a key={link.id} onClick={() => setMenu(false)} href={`#${link.id}`} aria-current={view === link.id ? 'page' : undefined} className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-bold hover:bg-[#e8eee0] ${view === link.id ? 'bg-[#e8eee0]' : ''}`}>{link.name}</a>)}
        </nav>
      </header>

      <main className={`${shell} pb-16 pt-5 sm:pt-7`}>
        {banners.map((row) => <section key={row.id} className="mb-5 flex flex-wrap items-center gap-4 rounded-xl border border-[#dbe8db] bg-[#e5efdf] p-4"><Media source={text(row, 'image')} className="h-20 max-w-full rounded-lg object-cover" /><div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold break-words">{content(row, 'name')}</h2><p className="text-sm font-semibold">{content(row, 'description')}</p></div>{row.link && safeLink(text(row, 'link')) && <a href={safeLink(text(row, 'link'))} className="inline-flex min-h-11 items-center rounded-lg bg-pine px-4 text-sm font-extrabold text-white">{content(row, 'cta') || t.about}</a>}</section>)}
        {authView ? <Account key={`${authView}/${detail}`} view={authView} detail={detail} /> : view === 'home' ? (
          <>
            <section className="relative isolate overflow-hidden rounded-[23px] bg-[#173b2b] text-white sm:rounded-[27px]">
              {imageFailed !== heroImage && <img src={heroImage} alt="" fetchPriority="high" onError={() => setImageFailed(heroImage)} className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_56%] sm:object-center" />}
              <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,34,23,.97),rgba(10,34,23,.86)_33%,rgba(10,34,23,.29)_73%,rgba(10,34,23,.08))]" />
              <div className="flex min-h-[480px] flex-col justify-center px-5 py-11 sm:px-10 lg:px-[56px] lg:py-[56px]">
                <div className="mb-5 inline-flex w-fit max-w-full items-center gap-2 rounded-full border border-[#bce0a460] bg-[#1d422ee8] px-3 py-2 text-xs font-extrabold tracking-[.1em] text-[#e1f1aa]"><span className="size-1.5 shrink-0 rounded-full bg-[#e1f1aa]" />{t.tag}</div>
                <h1 ref={heading} tabIndex={-1} className="max-w-[850px] text-[clamp(2.25rem,5.05vw,4.75rem)] leading-[1.035] font-extrabold tracking-[-.065em] break-words">{content(home, 'heroTitle') || t.title[0]}<br /><span className="text-[#deef9e]">{content(home, 'heroAccent') || t.title[1]}</span></h1>
                <p className="mt-5 mb-7 max-w-[480px] text-base leading-[1.65] font-medium text-[#f1f6eb] sm:text-lg">{content(home, 'description') || t.intro}</p>
                {searchBox(true)}
                {content(home, 'cta') && safeLink(text(home, 'link')) && <a href={safeLink(text(home, 'link'))} className="mt-4 inline-flex min-h-11 w-fit items-center rounded-lg bg-[#d9ec9a] px-4 text-sm font-extrabold text-ink">{content(home, 'cta')}</a>}
              </div>
              {!home.image && imageFailed !== heroImage && <div className="absolute right-5 bottom-5 hidden items-center gap-1.5 rounded-full bg-[#143526] px-3.5 py-2 text-sm font-bold lg:flex"><Icon name="pin" className="size-4 text-[#deef9e]" />{t.place}</div>}
            </section>
            {([
              [t.names[0], categoryRows.filter((row) => list(text(home, 'categories')).includes(row.id)), 'services'],
              [tr('Professionals'), professionals.filter((row) => list(text(home, 'professionals')).includes(row.id)), 'professionals'],
              [t.blog, postRows.filter((row) => list(text(home, 'posts')).includes(row.id)), 'blog'],
            ] as const).map(([label, rows, target]) => rows.length > 0 && <section className="mt-9" key={label}><h2 className={cmsHeading}>{label}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows.map((row) => <CMSCard key={row.id} row={row} lang={lang} neutral={target === 'professionals'} href={`#${target}/${row.slug || row.id}`} />)}</div></section>)}
            {content(home, 'body') && <section className={`mt-8 ${cmsCard}`}><h2 className={cmsHeading}>{content(home, 'sectionTitle')}</h2><Prose value={content(home, 'body')} /></section>}

            <section aria-labelledby="market-heading" className="mt-11 lg:mt-[53px]">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
                <div>
                  <p className="mb-2.5 flex items-center gap-2.5 text-xs font-extrabold tracking-[.15em] text-[#365b45]"><span className="h-0.5 w-[23px] rounded-full bg-[#689568]" />{t.section}</p>
                  <h2 id="market-heading" className="text-[clamp(1.88rem,3.55vw,3.15rem)] leading-[1.12] font-extrabold tracking-[-.06em]">{t.heading}</h2>
                </div>
                <p className="max-w-[300px] pb-1 text-sm leading-relaxed font-semibold text-[#4c6053] lg:text-right">{t.sectionText}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
                {catalog.map((item, i) => (
                  <a key={item.id} href={`#${item.id}`} className="group relative isolate flex min-h-[224px] flex-col items-start overflow-hidden rounded-[20px] border border-[#e0e7dc] bg-white p-5 shadow-[0_4px_12px_#25452a07] transition-colors hover:border-[#9cb19a] lg:p-6">
                    <span className={`mb-4 grid size-12 place-items-center rounded-[13px] ${item.color}`}><Icon name={item.icon} className="size-6" /></span>
                    <svg viewBox="45 12 190 200" fill="none" aria-hidden="true" className={`pointer-events-none absolute -right-5 bottom-0 -z-10 w-[55%] opacity-[.12] ${item.art}`}><circle cx="162" cy="125" r="83" fill="currentColor" opacity=".18" /><path d={item.pattern} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    <h3 className="text-[24px] leading-[1.15] font-extrabold tracking-[-.04em]">{t.names[i]}</h3>
                    <p className="mt-2 mb-3 max-w-[285px] text-sm leading-relaxed font-semibold text-[#4c6053]">{t.descriptions[i]}</p>
                    <span className="mt-auto inline-flex min-h-8 items-center gap-2 text-sm font-extrabold text-pine group-hover:underline">{t.actions[i]}<Icon name="up" className="size-4" /></span>
                  </a>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="min-h-[60vh]">
            <div className="rounded-[24px] bg-[#e8efe3] px-5 py-10 sm:px-10">
              <a href="#home" className="mb-3 inline-flex min-h-11 items-center gap-2 rounded text-sm font-extrabold text-pine"><Icon name="arrow" className="size-4 rotate-180" />{t.home}</a>
              <h1 ref={heading} tabIndex={-1} className="text-4xl font-extrabold tracking-[-.06em] sm:text-6xl">{pageTitle}</h1>
              {active >= 0 && <p className="mt-4 max-w-md text-base font-semibold">{t.descriptions[active]}</p>}
              {view === 'search' && <div className="mt-6">{searchBox()}</div>}
              {view === 'about' && <p className="mt-5 max-w-lg text-base leading-relaxed font-semibold">{content(page, 'description') || t.intro}</p>}
              {view === 'blog' && !post && <p className="mt-5 max-w-lg text-base leading-relaxed font-semibold">{t.blogText}</p>}
            </div>
            {view === 'services' && <div className="mt-6 space-y-6">
              {categoryRow && <a className="inline-flex min-h-11 items-center font-extrabold underline" href="#services">{t.names[0]}</a>}
              {!categoryRow ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{categoryRows.map((row) => <CMSCard key={row.id} row={row} lang={lang} href={`#services/${row.slug}`} />)}{!categoryRows.length && <p>{t.empty}</p>}</div> : <><p>{content(categoryRow, 'description')}</p><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{categoryRows.filter((row) => row.parent === categoryRow.id).map((row) => <CMSCard key={row.id} row={row} lang={lang} href={`#services/${row.slug}`} />)}{serviceRows.filter((row) => row.category === categoryRow.id).map((row) => <CMSCard key={row.id} row={row} lang={lang} subtitle={content(serviceRows.find((item) => item.id === row.parent), 'name')} />)}</div></>}
            </div>}
            {view === 'professionals' && <div className="mt-6">{professional ? <article className={`max-w-3xl ${cmsCard}`}><a href="#professionals" className="inline-flex min-h-11 items-center font-extrabold underline">{tr('Professionals')}</a><Media source={text(professional, 'image')} className="mb-4 max-h-64 rounded-xl" /><p className="text-lg font-extrabold">{content(professional, 'profession')}</p><p>{[content(professional, 'region'), content(professional, 'district', true)].filter(Boolean).join(' · ')}</p><p>{tr('Verified')}{professional.rating ? ` · ${new Intl.NumberFormat(lang).format(Number(professional.rating))}/5` : ''}</p><p>{content(professional, 'description')}</p><div className="mt-4 grid gap-4 sm:grid-cols-2">{list(text(professional, 'portfolio')).map((url, i) => <Media key={i} source={url} className="h-40 w-full rounded-xl object-cover" />)}</div>{data.reviews.filter((row) => row.professional === professional.id && row.status === 'Visible').map((row) => <div key={row.id} className="mt-4 border-t border-[#dce8dc] pt-4"><h2 className="font-extrabold">{content(row, 'name')}</h2><p>{content(row, 'body')}</p></div>)}</article> : !detail && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{professionals.map((row) => <CMSCard key={row.id} row={row} lang={lang} neutral href={`#professionals/${row.id}`} subtitle={tr('Verified')} />)}{!professionals.length && <p>{t.empty}</p>}</div>}</div>}
            {view === 'blog' && <div className="mt-6">{post ? <article className={`mx-auto max-w-3xl ${cmsCard}`}><a href="#blog" className="inline-flex min-h-11 items-center font-extrabold underline">{t.blog}</a><Media source={text(post, 'image')} className="mb-4 max-h-80 w-full rounded-xl object-cover" /><p className="mb-4">{content(post, 'description')}</p><Prose value={content(post, 'body') || tr('Translation unavailable')} /><p className="mt-4">{list(content(post, 'tags')).join(' · ')}</p></article> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{postRows.map((row) => <CMSCard key={row.id} row={row} lang={lang} href={`#blog/${row.slug}`} subtitle={content(data.blogCategories.find((item) => item.id === row.category && item.status === 'Active'), 'name')} />)}{!postRows.length && <p>{t.empty}</p>}</div>}</div>}
            {(view === 'about' || view === 'page') && page && <div className="mt-6 space-y-4">
              {(content(page, 'description') || content(page, 'body') || page.image) && <article className={cmsCard}><Media source={text(page, 'image')} className="mb-4 max-h-80 w-full rounded-xl object-cover" />{view === 'page' && <p className="mb-3">{content(page, 'description')}</p>}<Prose value={content(page, 'body')} /></article>}
              {page.slug === 'faq' && [...new Set(ordered(data.faq).filter((row) => row.status === 'Active').map((row) => content(row, 'group')))].map((group) => <section key={group} className={cmsCard}>{group && <h2 className={cmsHeading}>{group}</h2>}{ordered(data.faq).filter((row) => row.status === 'Active' && content(row, 'group') === group).map((row) => <details key={row.id} className="border-b border-[#e4ebe2] last:border-0"><summary className="min-h-11 cursor-pointer py-3 font-extrabold">{content(row, 'name')}</summary><div className="pb-3"><Prose value={content(row, 'body') || tr('Translation unavailable')} /></div></details>)}</section>)}
              {page.slug === 'contact' && <div className={cmsCard}>{[settings.phone, settings.email, content(settings, 'address'), content(settings, 'hours')].filter(Boolean).map((value, i) => <p key={i} className="py-1">{value}</p>)}{list(text(settings, 'socials')).filter(safeLink).map((url) => <a key={url} className="block min-h-11 py-2 break-all underline" href={safeLink(url)}>{url}</a>)}</div>}
            </div>}
            {(active > 0 || view === 'search') && (
              <>
                <div className="my-6 flex flex-wrap gap-2">
                  {['', ...(active >= 0 ? t.categories[active] : t.names)].map((option) => <button key={option} onClick={() => setFilter(option)} aria-pressed={option === filter} className={`min-h-11 rounded-full border px-4 text-sm font-extrabold ${option === filter ? 'border-pine bg-pine text-white' : 'border-[#c8d7c8] bg-white hover:bg-[#edf2e8]'}`}>{option || t.all}</button>)}
                </div>
                {view === 'search' && (!filter || filter === t.names[0]) && matching.length > 0 ? <div className="grid gap-4 sm:grid-cols-2">{matching.map((row) => <CMSCard key={row.id} row={row} lang={lang} href={`#services/${row.category ? text(categoryRows.find((item) => item.id === row.category), 'slug') : row.slug}`} />)}</div> : <div role="status" className="mb-8 grid justify-items-center rounded-[20px] border border-[#e0e7dc] bg-white px-4 py-12 text-center">
                  <span className="grid size-12 place-items-center rounded-xl bg-[#e8efe3] text-pine"><Icon name={active >= 0 ? catalog[active].icon : 'search'} /></span>
                  <h2 className="mt-3 text-xl font-extrabold">{view === 'search' ? tr(result ? 'No matching records' : 'Search the service catalog') : t.empty}</h2>
                  {(filter || (view === 'search' && result)) && <p className="mt-2 max-w-full text-sm font-bold break-words text-pine">{[view === 'search' ? result : '', filter].filter(Boolean).join(' · ')}</p>}
                  {view !== 'search' && <p className="mt-2 text-sm font-semibold text-[#4c6053]">{t.emptyNote}</p>}
                </div>}
              </>
            )}
          </section>
        )}
      </main>

      <footer className="border-t border-[#e1e8dd] bg-[#eef2e9]">
        <div className={`${shell} flex min-h-[90px] flex-wrap items-center justify-between gap-3 py-5 text-sm font-bold text-[#40584a]`}>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-extrabold text-pine">{name}</span><span>{content(footer, 'description') || t.footer}</span></div><p className="mt-2 break-words">{[footer.phone, footer.email, content(footer, 'copyright')].filter(Boolean).join(' · ')}</p></div>
          <div className="flex flex-wrap items-center gap-x-3">{ordered(data.pages).filter((row) => row.status === 'Published' && row.slug !== 'about').map((row) => <a key={row.id} className="inline-flex min-h-11 items-center underline" href={`#page/${row.slug}`}>{content(row, 'name')}</a>)}
            {list(content(footer, 'nav')).map((entry, i) => { const [label, url] = entry.split('|'); return url && safeLink(url) && <a key={i} className="inline-flex min-h-11 items-center underline" href={safeLink(url)}>{label}</a> })}
            {list(text(footer, 'socials') || text(settings, 'socials')).filter(safeLink).map((url, i) => <a key={i} className="inline-flex min-h-11 items-center underline" href={safeLink(url)}>{new URL(url, window.location.href).hostname}</a>)}
            <a href={`${import.meta.env.BASE_URL}admin`} className="inline-flex min-h-11 items-center underline">{tr('Admin panel')}</a><span className="rounded-full border border-[#cbd9c8] px-3 py-1.5 text-xs font-extrabold">{t.preview}</span></div>
        </div>
      </footer>

    </>
  )
}

function CMSCard({ row, lang, href, subtitle, neutral }: { row: Entry; lang: Language; href?: string; subtitle?: string; neutral?: boolean }) {
  const description = localized(row, 'description', lang) || localized(row, 'profession', lang)
  const content = <><Media source={text(row, 'image') || text(row, 'icon')} className="mb-3 h-28 w-full rounded-lg object-cover" />{!(row.image || row.icon) && <span className="mb-3 grid size-10 place-items-center rounded-xl bg-[#e8efe3] text-pine"><Icon name={neutral ? 'user' : row.id.startsWith('post') ? 'sprout' : 'tools'} /></span>}{subtitle && <p className="mb-1 text-sm font-bold text-[#486654]">{subtitle}</p>}<h3 className="text-lg font-extrabold break-words text-ink">{localized(row, 'name', lang, neutral)}</h3>{description && <p className="mt-1">{description}</p>}</>
  return href ? <a href={href} className={`relative block min-h-11 pr-12 transition-colors hover:border-[#93b397] hover:bg-[#f6faf4] ${cmsCard}`}>{content}<Icon name="arrow" className="absolute right-4 bottom-5 size-5" /></a> : <article className={cmsCard}>{content}</article>
}
