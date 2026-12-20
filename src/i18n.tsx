import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { messages } from './messages'

export const languages = ['uz', 'ru', 'en'] as const
export type Language = typeof languages[number]
export const languageNames = { uz: 'O‘zbekcha', ru: 'Русский', en: 'English' }
const key = 'hunarmarket-language'
const dictionary = new Map(Object.entries(messages))
export function translate(lang: Language, source: string, values: Record<string, string | number> = {}) {
  const translation = lang === 'en' ? source : dictionary.get(source)?.[lang === 'uz' ? 0 : 1] ?? source
  return translation.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match))
}
export const hasTranslation = (source: string) => dictionary.has(source)
const Locale = createContext<Language>('uz')
const SetLocale = createContext<(lang: Language) => void>(() => {})
export function I18n({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(() => {
    try { const stored = localStorage.getItem(key) as Language; return languages.includes(stored) ? stored : 'uz' } catch { return 'uz' }
  })
  useEffect(() => { document.documentElement.lang = lang; try { localStorage.setItem(key, lang) } catch { /* session-only */ } }, [lang])
  return <Locale.Provider value={lang}><SetLocale.Provider value={setLang}>{children}</SetLocale.Provider></Locale.Provider>
}
export function useLocale() {
  const lang = useContext(Locale)
  const setLang = useContext(SetLocale)
  return { lang, setLang, t: (source: string, values?: Record<string, string | number>) => translate(lang, source, values) }
}
export function LanguageSelect({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useLocale()
  return <select aria-label={t('Language')} value={lang} onChange={(e) => setLang(e.target.value as Language)} className={`min-h-11 max-w-full rounded-lg border border-[#d2dfd3] bg-white px-2 text-sm font-bold text-pine ${className}`}>
    {languages.map((code) => <option key={code} lang={code} value={code}>{languageNames[code]}</option>)}
  </select>
}
