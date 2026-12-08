import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { heroForDevice } from '@/lib/hero-device'
import { getStoreForRequest as getStoreCached } from '@/lib/store-request'
import ThemeRunner from '@/components/ThemeRunner'
import { themeKey } from '@/components/theme/themeKey'

export const dynamic = 'force-dynamic'


function StoreNotFound({ domain }: { domain: string }) {
  return (
    <div className="absolute top-0 left-0 w-full z-[100] h-screen flex items-center justify-center bg-gray-50" >
      <div className="text-center p-8 bg-white rounded-2xl shadow-xl border border-gray-100">
        <h1 className="text-5xl font-black mb-2 text-red-500">404</h1>
        <h2 className="text-xl text-gray-800 font-bold mb-4">المتجر غير موجود</h2>
        <p className="text-gray-400 font-mono text-sm">Domain: {domain}</p>
      </div>
    </div>
  )
}

function StoreInactive({ store }: { store: any }) {
  const isRTL = store.language === 'ar'
  return (
    <div className="absolute top-0 left-0 w-full z-[100] h-screen flex items-center justify-center bg-gray-100" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="text-center p-10 bg-white rounded-2xl shadow-2xl border-t-4" style={{ borderColor: store.design?.primaryColor , padding:100 }}>
        <h1 className="text-2xl font-bold mb-3">{isRTL ? 'المتجر غير نشط' : 'Store Inactive'}</h1>
        <p className="text-gray-600 italic">{store.name}</p>
      </div>
    </div>
  )
}

// canonical الرئيسية/القسم على الدومين الرسمي (metadataBase في layout المتجر)؛ البحث يشير للرئيسية
export async function generateMetadata(props: {
  searchParams: Promise<{ category?: string; search?: string; page?: string }>
}): Promise<Metadata> {
  const { category, search, page } = await props.searchParams
  if (search) return { alternates: { canonical: '/' } }
  const q = new URLSearchParams()
  if (category) q.set('category', category)
  if (page && page !== '1') q.set('page', page)
  const qs = q.toString()
  return { alternates: { canonical: qs ? `/?${qs}` : '/' } }
}

export default async function StorePage(props: {
  params: Promise<{ domain: string }>
  searchParams: Promise<{ category?: string; search?: string; page?: string }>
}) {
  const { domain } = await props.params
  const { category, search, page } = await props.searchParams

  const store = await getStoreCached(domain, category, search, page)

  if (!store) return <StoreNotFound domain={domain} />
  if (!store.isActive) return <StoreInactive store={store} />

  const slug     = themeKey(store)
  const bundleUrl = `/api/themes/${slug}`

  const h = await headers()

  return (
    <>
      {/* الأطقم في الرئيسية يرسمها الثيم نفسه (export Bundle + سلايدر تحت غلافه) — ثيم لا يدعمها لا يعرض شيئاً */}
      <ThemeRunner
        bundleUrl={bundleUrl}
        exportName="Home"
        themeProps={{ store: heroForDevice(store, h.get('user-agent')), page: +(page || 1), domain }}
      />
    </>
  )
}
