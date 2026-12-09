// مسار واحد لكل صفحات المتجر: الرابط ← resolveStoreRoute ← بيانات الصفحة وسيوها هنا (في الخادم).
// المرحلة 1: كل نوع يُعرض كما كان (مكوّن الثيم باسمه القديم: Home، Details، Cart…).
// المرحلة 2: الثيم يتولى العرض داخل main حسب route.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { resolveStoreRoute } from '@/lib/store-route'
import Home, { generateMetadata as homeMetadata } from '../_routes/home'
import Product, { generateMetadata as productMetadata } from '../_routes/product'
import Bundle, { generateMetadata as bundleMetadata } from '../_routes/bundle'
import Confirm, { generateMetadata as confirmMetadata } from '../_routes/confirm'
import Cart from '../_routes/cart'
import StaticPage from '../_routes/static-page'
import Success from '../_routes/success'
import Successfully from '../_routes/successfully'
import { getStoreForRequest } from '@/lib/store-request'
import CodeThemePage, { codeThemeMetadata, isCodeThemeStore } from '@/code-theme/CodeThemePage'

export const dynamic = 'force-dynamic'

type SP = Record<string, string | undefined>
type Props = { params: Promise<{ domain: string; path?: string[] }>; searchParams: Promise<SP> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { domain, path } = await props.params
  const r = resolveStoreRoute(path)
  // ثيم بالكود: خريطة روابطه هي التي تقرّر (رابط التأكيد يبقى لنا)
  if (r.kind !== 'confirm' && await isCodeThemeStore(await getStoreForRequest(domain))) return codeThemeMetadata(domain, path, await props.searchParams)
  switch (r.kind) {
    case 'home': return homeMetadata({ searchParams: props.searchParams as any })
    case 'product': return productMetadata({ params: Promise.resolve({ domain, id: r.id }) })
    case 'bundle': return bundleMetadata({ params: Promise.resolve({ domain, slug: r.slug }) })
    case 'confirm': return confirmMetadata({ params: Promise.resolve({ domain, token: r.token }) })
    case 'not-found': notFound() // قبل بدء البث ← حالة 404 حقيقية
    default: return {}
  }
}

export default async function StoreRoutePage(props: Props) {
  const { domain, path } = await props.params
  const r = resolveStoreRoute(path)
  if (r.kind !== 'confirm' && await isCodeThemeStore(await getStoreForRequest(domain))) return <CodeThemePage domain={domain} path={path} searchParams={await props.searchParams} />
  switch (r.kind) {
    case 'home': return <Home params={Promise.resolve({ domain })} searchParams={props.searchParams as any} />
    case 'product': return <Product params={Promise.resolve({ domain, id: r.id })} />
    case 'bundle': return <Bundle params={Promise.resolve({ domain, slug: r.slug })} />
    case 'confirm': return <Confirm params={Promise.resolve({ domain, token: r.token })} />
    case 'cart': return <Cart />
    case 'success': return <Success />
    case 'successfully': await Successfully({ params: Promise.resolve({ domain }), searchParams: props.searchParams as any }); return null // يعيد التوجيه
    case 'page': return <StaticPage page={r.slug} />
    default: notFound()
  }
}
