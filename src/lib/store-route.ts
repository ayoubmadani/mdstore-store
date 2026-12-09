// مسار المتجر الواحد: الرابط ← نوع الصفحة وبياناتها. المتجر يجلب البيانات والسيو، والثيم يرسم.
export type StoreRoute =
  | { kind: 'home' }
  | { kind: 'product'; id: string }
  | { kind: 'cart' }
  | { kind: 'bundle'; slug: string }
  | { kind: 'success' }
  | { kind: 'successfully' }
  | { kind: 'confirm'; token: string }
  | { kind: 'page'; slug: string }
  | { kind: 'not-found' }

export function resolveStoreRoute(path: string[] = []): StoreRoute {
  const seg = path.map((s) => { try { return decodeURIComponent(s) } catch { return s } })
  const [a, b, ...rest] = seg
  if (!a) return { kind: 'home' }
  if (rest.length) return { kind: 'not-found' }
  if (b !== undefined) {
    if (a === 'product') return { kind: 'product', id: b }
    if (a === 'bundle') return { kind: 'bundle', slug: b }
    if (a === 'confirm') return { kind: 'confirm', token: b }
    return { kind: 'not-found' }
  }
  if (a === 'cart') return { kind: 'cart' }
  if (a === 'success') return { kind: 'success' }
  if (a === 'successfully') return { kind: 'successfully' }
  return { kind: 'page', slug: a }
}

/** مسار المتصفح ← نوع الصفحة (محلياً يبدأ المسار بالدومين: /x.mdstore.top/cart). نفس القاعدة في المتجر والثيم */
export function routeOfPathname(pathname: string): StoreRoute {
  const parts = String(pathname || '/').split('/').filter(Boolean)
  if (parts[0]?.includes('.')) parts.shift()
  return resolveStoreRoute(parts)
}
