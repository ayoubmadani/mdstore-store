import { cache } from 'react'
import { getStoreByDomain } from './api'
import { storeArgs } from './store-args'

// تطوير فقط: تجربة قالب «صمّم متجرك» قبل وجود النشر إلى R2.
// DEV_SITE_FILE = ملف الإعدادات الذي يكتبه زر «نشر» في المحرر محلياً ← المتجر يستعمل ثيم mds-editable به.
async function withDevSite<T extends Record<string, any> | null>(store: T): Promise<T> {
  if (process.env.NODE_ENV === 'production' || !process.env.DEV_SITE_FILE || !store) return store
  try {
    const { readFile } = await import('node:fs/promises')
    const site = JSON.parse(await readFile(process.env.DEV_SITE_FILE, 'utf8'))
    return { ...store, site, theme: { ...(store.theme || {}), slug: 'mds-editable' } }
  } catch {
    return store // لا ملف بعد ← المتجر كما هو
  }
}

const load = cache(async (domain: string, category: string, search: string, page: string) =>
  withDevSite(await getStoreByDomain(domain, category || undefined, search || undefined, page || undefined)),
)

/**
 * متجر هذا الطلب. الـ layout والصفحة (وصفحة المنتج) يستعملون هذه الدالة نفسها،
 * فيُستدعى الـ API مرة واحدة لكل فتح صفحة بدل مرتين.
 */
export function getStoreForRequest(domain: string, category?: string, search?: string, page?: string) {
  return load(domain, ...storeArgs(category, search, page))
}
