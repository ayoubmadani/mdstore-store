import type { Metadata } from 'next'
import ConfirmClient from './ConfirmClient'

// صفحة الزبون من رسالة SMS داخل ثيم المتجر: {دومين المتجر}/confirm/{token}
// تأكيد / إلغاء مع سبب / تأجيل مع تاريخ / اتصال بالمتجر
export const metadata: Metadata = {
  title: 'تأكيد الطلب',
  robots: { index: false, follow: false },
}

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return <ConfirmClient token={token} />
}
