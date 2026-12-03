// عنوان الموقع الرسمي الوحيد (canonical). كل الروابط في sitemap و og و JSON-LD تُبنى منه.
// الرسمي mdstore.top بدون www؛ www.mdstore.top يُحوَّل إليه بـ 301 من middleware.
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://mdstore.top').replace(/\/$/, '');
export const SITE_HOST = new URL(SITE_URL).host.toLowerCase();
export const OG_IMAGE = '/og/mdstore-default.png';

// روابط الحسابات الرسمية — ضع الرابط ليظهر في الفوتر و JSON-LD (sameAs). الفارغ لا يُعرض.
export const SOCIAL = {
  facebook: '',
  instagram: '',
  twitter: '',
  linkedin: '',
};
export const SOCIAL_LINKS = Object.values(SOCIAL).filter(Boolean);
