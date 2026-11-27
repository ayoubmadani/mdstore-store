import type { Metadata } from 'next'
import ThemeRunner from '@/components/ThemeRunner'
import OrderConfirm from '@/components/confirm/OrderConfirm'
import { confirmStrings } from '@/components/confirm/useOrderConfirm'
import { getStoreForRequest } from '@/lib/store-request'

type Props = { params: Promise<{ domain: string; token: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { domain } = await props.params
  const store = await getStoreForRequest(domain)
  return { title: confirmStrings(store?.language).title, robots: { index: false, follow: false } }
}

// رابط رسالة SMS: {دومين المتجر}/confirm/{token} — داخل إطار الثيم (الشريط العلوي والفوتر من layout المتجر).
// الثيم يرسم الصفحة بأسلوبه (export function Confirm بـ useOrderConfirm من @mdstore/theme-kit)،
// وإلا الصفحة المشتركة. الـ API هو من يقرر ويغيّر حالة الطلب.
export default async function ConfirmPage(props: Props) {
  const { domain, token } = await props.params
  const store = await getStoreForRequest(domain)
  const shared = <OrderConfirm token={token} store={store} />
  if (!store) return shared
  return (
    <ThemeRunner
      bundleUrl={`/api/themes/${store.theme?.slug || 'default'}`}
      exportName="Confirm"
      strict
      missing={shared}
      themeProps={{ store, token, domain }}
    />
  )
}
