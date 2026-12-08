'use client'

import { useEffect, useState } from 'react'
import PreviewContent from '../PreviewContent'
import { buildPreviewStore } from '@/lib/mock-preview-store'

// بروتوكول الرسائل — نفس mdstore-editor/src/lib/bridge.js
//   المعاينة → المحرر: { type: 'mds:ready' } · { type: 'mds:select', id }
//   المحرر → المعاينة: { type: 'mds:site', site, page } · { type: 'mds:highlight', id }
const MSG = { READY: 'mds:ready', SELECT: 'mds:select', SITE: 'mds:site', HIGHLIGHT: 'mds:highlight', CATALOG: 'mds:catalog' }

// أصول المحرر المسموح لها بإرسال المسودة
const EDITOR_ORIGINS = (process.env.NEXT_PUBLIC_EDITOR_ORIGINS || 'http://localhost:5180,https://design.mdstore.top')
  .split(',').map((s) => s.trim()).filter(Boolean)

const HIGHLIGHT_CSS = `
  [data-mds-section] { cursor: pointer; }
  [data-mds-section]:hover { outline: 2px dashed rgba(13,148,136,.55); outline-offset: -2px; }
  [data-mds-section].mds-selected { outline: 2px solid #0d9488; outline-offset: -2px; }
`

export default function EditClient({ theme }: { theme: string }) {
  const [site, setSite] = useState<unknown>(null)
  const [editor, setEditor] = useState<string | null>(null)
  const [page, setPage] = useState<'home' | 'product'>('home') // صفحة المعاينة التي يحررها التاجر

  // اللغة من مسودة المحرر لاحقاً (لغة المتجر). الآن: العربية
  useEffect(() => {
    document.documentElement.dir = 'rtl'
    document.documentElement.lang = 'ar'
  }, [])

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== window.parent || !EDITOR_ORIGINS.includes(e.origin)) return
      const d = e.data
      if (d?.type === MSG.SITE && d.site && typeof d.site === 'object') {
        // أول مسودة: نرسل للمحرر منتجات المتجر (بيانات المعاينة) ليختار منها
        setEditor((prev) => {
          if (!prev) {
            const products = (buildPreviewStore(theme, 'ar').products || []).map((p: any) => ({
              id: String(p.id), name: p.name, image: p.productImage || p.imagesProduct?.[0]?.imageUrl || '', price: p.price,
            }))
            window.parent?.postMessage({ type: MSG.CATALOG, products }, e.origin)
          }
          return e.origin
        })
        setSite(d.site)
        setPage(d.page === 'product' ? 'product' : 'home')
      }
      if (d?.type === MSG.HIGHLIGHT) {
        document.querySelectorAll('.mds-selected').forEach((el) => el.classList.remove('mds-selected'))
        if (typeof d.id === 'string' && d.id) {
          const el = document.querySelector(`[data-mds-section="${CSS.escape(d.id)}"]`)
          el?.classList.add('mds-selected')
          el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
      }
    }
    window.addEventListener('message', onMsg)
    // لا نعرف أصل المحرر قبل أول رسالة: نعلن الجاهزية لكل الأصول المسموحة (الرسالة لا تحمل بيانات)
    EDITOR_ORIGINS.forEach((o) => window.parent?.postMessage({ type: MSG.READY }, o))
    return () => window.removeEventListener('message', onMsg)
  }, [theme])

  // الضغط على قسم يحدده في المحرر (قبل أي معالج آخر)
  useEffect(() => {
    if (!editor) return
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement)?.closest?.('[data-mds-section]')
      if (!el) return
      e.preventDefault()
      e.stopPropagation()
      window.parent?.postMessage({ type: MSG.SELECT, id: el.getAttribute('data-mds-section') }, editor)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [editor])

  if (!site) return null
  return (
    <>
      <style>{HIGHLIGHT_CSS}</style>
      <PreviewContent theme={theme} lang="ar" page={page} site={site} />
    </>
  )
}
