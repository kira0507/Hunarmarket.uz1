import { useState } from 'react'
import { safeImage, safeLink } from './cms'
import { useLocale } from './i18n'

export function Media({ source, className = '' }: { source: string; className?: string }) {
  const [failed, setFailed] = useState('')
  const { t } = useLocale()
  const url = safeImage(source)
  if (!url) return null
  return failed === url ? <div role="img" aria-label={t('Image unavailable')} className={`grid place-items-center bg-[#e7eee5] text-sm font-bold text-pine ${className}`}><span aria-hidden="true" className="text-center">{t('Image unavailable')}</span></div> : <img src={url} alt="" loading="lazy" className={className} onError={() => setFailed(url)} />
}

const inline = (line: string) => line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
  if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
  if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>
  const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  return link && safeLink(link[2]) ? <a key={i} href={safeLink(link[2])} className="font-bold underline">{link[1]}</a> : part
})

export function Prose({ value }: { value: string }) {
  const blocks = value.split('\n')
  return <div className="space-y-3 break-words text-base leading-relaxed">{blocks.map((line, i) => {
    const image = line.match(/^!\[[^\]]*\]\(([^)]+)\)$/)
    if (image) return <Media key={i} source={image[1]} className="max-h-80 w-full rounded-xl object-contain" />
    if (line.startsWith('## ')) return <h3 key={i} className="text-xl font-extrabold">{inline(line.slice(3))}</h3>
    if (line.startsWith('> ')) return <blockquote key={i} className="border-l-2 border-pine pl-4 italic">{inline(line.slice(2))}</blockquote>
    const kind = /^\d+\. /.test(line) ? 'ol' : /^- /.test(line) ? 'ul' : null
    if (kind) {
      const expr = kind === 'ol' ? /^\d+\. / : /^- /
      if (i > 0 && expr.test(blocks[i - 1])) return null
      const items = []
      for (let j = i; j < blocks.length && expr.test(blocks[j]); j++) items.push(blocks[j].replace(expr, ''))
      const List = kind
      return <List key={i} className={`pl-6 ${kind === 'ol' ? 'list-decimal' : 'list-disc'}`}>{items.map((item, j) => <li key={j}>{inline(item)}</li>)}</List>
    }
    return line ? <p key={i}>{inline(line)}</p> : null
  })}</div>
}
