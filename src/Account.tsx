import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { accountHref, auth, canAccess, demoCredentials, isEmail, isIdentifier, isPhone, strongPassword, type Role } from './auth'
import { useLocale } from './i18n'

export const useProfile = () => useSyncExternalStore(auth.subscribe, auth.current)
const cta = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-pine px-4 py-2 text-sm font-extrabold text-white hover:bg-[#24533b] disabled:cursor-wait'
const link = 'inline-flex min-h-11 items-center font-extrabold text-pine underline underline-offset-4'
const field = 'mt-1 min-h-12 w-full rounded-xl border border-[#bdcfc0] bg-[#fafcf9] px-3 text-base font-medium'
const card = 'rounded-3xl border border-[#dce8dc] bg-white p-5 shadow-[0_12px_45px_#163c2c0a] sm:p-8'
const demoNote = 'Demo only. Use sample details and a test password. Accounts and edits stay in this browser; this is not secure authentication.'
export type AccountView = 'login' | 'register' | 'forgot-password' | 'account'

export function Account({ view, detail }: { view: AccountView; detail: string }) {
  const { t } = useLocale()
  const user = useProfile()
  const [role, setRole] = useState<'customer' | 'professional'>('customer')
  const [visible, setVisible] = useState<Record<string, boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const title = view === 'account' ? (detail === 'professional' ? 'Professional dashboard' : 'Customer dashboard') : view === 'register' ? 'Create an account' : view === 'forgot-password' ? 'Reset your password' : 'Sign in'
  useEffect(() => { document.title = `${t(title)} · HunarMarket` }, [t, title])
  const safe = view === 'account' && user && (['customer', 'professional'] as string[]).includes(detail) && canAccess(user, detail as Role)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const payload = new FormData(e.currentTarget)
    const val = (key: string) => String(payload.get(key) || '')
    const { name, email, phone, password, confirm, identifier } = Object.fromEntries(['name', 'email', 'phone', 'password', 'confirm', 'identifier'].map((key) => [key, val(key)]))
    const next: Record<string, string> = {}
    if (view === 'register') {
      if (name.trim().length < 2) next.name = 'Enter your full name.'
      if (!isEmail(email)) next.email = 'Enter a valid email address.'
      if (!isPhone(phone)) next.phone = 'Enter a valid phone number, including the country code if needed.'
      if (!strongPassword(password)) next.password = 'Use 10–128 characters with at least one letter and one number.'
      if (!confirm) next.confirm = 'Confirm your password.'
      else if (password !== confirm) next.confirm = 'The passwords do not match.'
      if (!payload.has('terms')) next.terms = 'Accept the terms to continue.'
    } else {
      if (!isIdentifier(identifier)) next.identifier = 'Enter a valid email address or phone number.'
      if (view === 'login' && !password) next.password = 'Enter your password.'
    }
    setErrors(next); setFeedback('')
    if (Object.keys(next).length) {
      const first = formRef.current?.elements.namedItem(Object.keys(next)[0])
      if (first instanceof HTMLElement) first.focus()
      return
    }
    setBusy(true)
    try {
      if (view === 'forgot-password') {
        const result = await auth.reset(identifier)
        setFeedback(result === 'demo' ? 'Password recovery is unavailable in demo mode. No message was sent.' : 'If an account exists, recovery instructions will be sent.')
        return
      }
      const profile = view === 'register' ? await auth.register({ name, email, phone, password, role }) : await auth.login(identifier, password, payload.has('remember'))
      if (profile.role === 'admin') location.assign(accountHref(profile))
      else { if (view === 'register') sessionStorage.setItem('hunarmarket-just-registered', profile.id); location.hash = accountHref(profile) }
    } catch (error) {
      const message = error instanceof Error && ['A demo account already uses that email or phone.', 'The email, phone or password is incorrect.', 'Check the highlighted fields.'].includes(error.message) ? error.message : 'This browser could not complete the request. Try again.'
      setErrors({ form: message })
    } finally { setBusy(false) }
  }

  function input(key: string, label: string, type: string, autocomplete: string, placeholder?: string) {
    const secret = type === 'password'
    return <div>
      <label htmlFor={`auth-${key}`} className="text-sm font-extrabold">{t(label)}</label>
      <div className="relative">
        <input id={`auth-${key}`} name={key} type={secret && visible[key] ? 'text' : type} autoComplete={autocomplete} required maxLength={secret ? 128 : 160} placeholder={placeholder && t(placeholder)} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `error-${key}` : undefined} className={`${field} ${secret ? 'pr-25' : ''}`} />
        {secret && <button type="button" aria-controls={`auth-${key}`} aria-label={`${t(visible[key] ? 'Hide' : 'Show')} · ${t(label)}`} aria-pressed={Boolean(visible[key])} onClick={() => setVisible((old) => ({ ...old, [key]: !old[key] }))} className="absolute right-1 top-1.5 min-h-11 rounded-lg px-3 text-sm font-extrabold text-pine hover:bg-[#e8efe3]">{t(visible[key] ? 'Hide' : 'Show')}</button>}
      </div>
      {errors[key] && <p id={`error-${key}`} className="mt-1 text-sm font-semibold text-[#983b2d]">{t(errors[key])}</p>}
    </div>
  }

  if (view === 'account') return <section className="mx-auto max-w-3xl py-8 sm:py-12">
    <div className={card}>
      <p className="mb-2 text-sm font-extrabold text-[#386047]">{t('Your account')}</p>
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-extrabold tracking-tight sm:text-5xl">{t(title)}</h1>
      {safe ? <>
        {sessionStorage.getItem('hunarmarket-just-registered') === user.id && <p role="status" className="mt-4 rounded-xl bg-[#eaf2de] p-3 text-sm font-bold">{t('Your demo account was created.')}</p>}
        <p className="mt-4 text-base text-[#40594a]">{t(user.role === 'professional' ? 'This is your professional account area. A public listing is not created automatically.' : 'This is your customer account area. You can browse the service catalog at any time.')}</p>
        <dl className="my-6 grid gap-3 sm:grid-cols-2">{[['Full name', user.name], ['Email address', user.email], ['Phone number', user.phone], ['Account type', t(user.role)]].map(([label, value]) => <div key={label} className="min-w-0 rounded-xl bg-[#f0f5ef] p-4"><dt className="text-sm font-bold text-[#40594a]">{t(label)}</dt><dd className="mt-1 break-words font-extrabold">{value}</dd></div>)}</dl>
        <div className="flex flex-wrap gap-4"><a href="#services" className={cta}>{t('Browse services')}</a><button className={link} onClick={() => { auth.logout(); sessionStorage.removeItem('hunarmarket-just-registered'); location.hash = 'login' }}>{t('Sign out')}</button></div>
      </> : <><p className="mt-4">{t('This account area is only available to the matching role.')}</p><a className={`${link} mt-2`} href={user ? accountHref(user) : '#login'}>{t(user ? 'Go to your account' : 'Sign in')}</a></>}
    </div>
  </section>

  return <section className="mx-auto max-w-xl py-5 sm:py-10">
    <div className={card}>
      <p className="mb-2 text-sm font-extrabold text-[#386047]">{t('Your account')}</p>
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t(title)}</h1>
      <p className="my-5 rounded-xl bg-[#eef4e7] p-3 text-sm leading-relaxed font-semibold text-[#364f40]">{t(demoNote)}</p>
      <form ref={formRef} noValidate onSubmit={submit} className="space-y-4" aria-busy={busy}>
        {view === 'register' ? <>
          {input('name', 'Full name', 'text', 'name')}
          <div className="grid gap-4 sm:grid-cols-2">{input('email', 'Email address', 'email', 'email')}{input('phone', 'Phone number', 'tel', 'tel', '+998 90 123 45 67')}</div>
          {input('password', 'Password', 'password', 'new-password')}
          <p className="text-sm text-[#40594a]">{t('Use 10–128 characters with at least one letter and one number.')}</p>
          {input('confirm', 'Confirm password', 'password', 'new-password')}
          <fieldset><legend className="mb-1 text-sm font-extrabold">{t('Account type')}</legend><div className="grid gap-2 sm:grid-cols-2">{(['customer', 'professional'] as const).map((value) => <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#bdcfc0] px-3 text-sm font-bold has-checked:bg-[#eaf2de]"><input type="radio" name="role" checked={role === value} onChange={() => setRole(value)} />{t(value)}</label>)}</div></fieldset>
          <div><label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" name="terms" required aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? 'terms-error' : undefined} />{t('I accept the demo terms.')}</label><details><summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-pine">{t('Read the demo terms')}</summary><p className="text-sm text-[#40594a]">{t('Use this preview for testing only. Do not enter personal information or a password you use elsewhere.')}</p></details>{errors.terms && <p id="terms-error" className="text-sm font-bold text-[#983b2d]">{t(errors.terms)}</p>}</div>
        </> : <>
          {input('identifier', 'Email or phone number', 'text', 'username')}
          {view === 'login' && <>{input('password', 'Password', 'password', 'current-password')}<div className="flex flex-wrap items-center justify-between gap-x-4"><label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" name="remember" />{t('Remember me')}</label><a className={`${link} text-sm`} href="#forgot-password">{t('Forgot password?')}</a></div></>}
        </>}
        {Object.keys(errors).length > 0 && <p role="alert" className="text-sm font-bold text-[#983b2d]">{t(errors.form || 'Check the highlighted fields.')}</p>}
        {feedback && <p role="status" className="rounded-xl bg-[#eef4e7] p-3 text-sm font-bold">{t(feedback)}</p>}
        <button className={`${cta} w-full`} disabled={busy}>{t(busy ? 'Please wait…' : view === 'forgot-password' ? 'Request password reset' : title)}</button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-x-2 text-sm"><span>{t(view === 'login' ? 'New to HunarMarket?' : view === 'register' ? 'Already have an account?' : 'Remember your password?')}</span><a href={view === 'login' ? '#register' : '#login'} className={link}>{t(view === 'login' ? 'Create an account' : 'Sign in')}</a></div>
      {view === 'login' && <details className="mt-2 border-t border-[#dce8dc]"><summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-pine">{t('Demo administrator credentials')}</summary><dl className="space-y-1 break-words text-sm"><div><dt className="inline font-bold">{t('Email address')}: </dt><dd className="inline">{demoCredentials.email}</dd></div><div><dt className="inline font-bold">{t('Password')}: </dt><dd className="inline">{demoCredentials.password}</dd></div></dl></details>}
    </div>
  </section>
}
