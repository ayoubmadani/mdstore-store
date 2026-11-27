import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import ConfirmClient from './ConfirmClient';

// صفحة الزبون من رسالة SMS (mdstore.top/c/{token}): تأكيد / إلغاء مع سبب / تأجيل مع تاريخ / اتصال بالمتجر
export const metadata: Metadata = {
  title: 'تأكيد الطلب',
  robots: { index: false, follow: false },
};

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();
  return <ConfirmClient token={token} locale={['ar', 'fr', 'en'].includes(locale) ? locale : 'ar'} />;
}
