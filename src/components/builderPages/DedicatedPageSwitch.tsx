'use client'

import { usePathname } from 'next/navigation'

// دومين مخصص لصفحة هبوط: كل المسارات تعرض الصفحة، ما عدا /success (صفحة "شكراً" بعد الطلب)
// و/confirm/{token} (رابط تأكيد الطلب في رسالة SMS — يُفتح على نفس الدومين الذي طلب منه الزبون)
export default function DedicatedPageSwitch({ page, success }: { page: React.ReactNode; success: React.ReactNode }) {
  const pathname = usePathname() || ''
  const own = /\/success(fully)?\/?$/.test(pathname) || /\/confirm\/[A-Za-z0-9]+\/?$/.test(pathname)
  return <>{own ? success : page}</>
}
