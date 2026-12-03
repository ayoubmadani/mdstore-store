// عنوان الموقع الرسمي الوحيد (canonical). كل الروابط في sitemap و og و JSON-LD تُبنى منه.
// يُبنى من NEXT_PUBLIC_ROOT_DOMAIN (mdstore.top بدون www) — لا من NEXT_PUBLIC_APP_URL (الذي فيه www ويبقى كما هو).
// www.mdstore.top يُحوَّل إليه بـ 301 من middleware.
const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'mdstore.top').toLowerCase().replace(/^www\./, '');
const IS_LOCAL = ROOT_DOMAIN.startsWith('localhost') || ROOT_DOMAIN.startsWith('127.0.0.1');
export const SITE_URL = `${IS_LOCAL ? 'http' : 'https'}://${ROOT_DOMAIN}`;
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
