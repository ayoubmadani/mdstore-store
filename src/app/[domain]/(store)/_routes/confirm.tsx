import type { Metadata } from 'next'
import ThemeRunner from '@/components/ThemeRunner'
import { confirmStrings } from '@/components/confirm/confirmStrings'
import { getStoreForRequest } from '@/lib/store-request'
import { themeKey } from '@/components/theme/themeKey'

type Props = { params: Promise<{ domain: string; token: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { domain } = await props.params
  const store = await getStoreForRequest(domain)
  return { title: confirmStrings(store?.language).title, robots: { index: false, follow: false } }
}

// رابط رسالة SMS: {دومين المتجر}/confirm/{token} — داخل إطار الثيم (الشريط العلوي والفوتر من layout المتجر).
// المتجر بيانات فقط: الثيم وحده يرسم الصفحة (export function Confirm بـ useOrderConfirm المدمج فيه).
// ثيم بلا Confirm ← لا يظهر شيء بين الشريط والفوتر (لا صفحة مشتركة). الـ API هو من يقرر ويغيّر حالة الطلب.
export default async function ConfirmPage(props: Props) {
  const { domain, token } = await props.params
  const store = await getStoreForRequest(domain)
  if (!store) return null
  return (
    <ThemeRunner
      bundleUrl={`/api/themes/${themeKey(store)}`}
      exportName="Confirm"
      strict
      themeProps={{ store, token, domain }}
    />
  )
}
