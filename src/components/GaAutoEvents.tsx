'use client';

// أحداث GA4 للمتجر تعمل في كل الثيمات دون تعديلها (لبيكسل Google الذي يضيفه التاجر أو ربط Google Analytics):
// - view_item_list: الرئيسية، صفحة تصنيف، نتائج بحث
// - begin_checkout: أول نقرة في حقل من استمارة طلب (استمارة فيها حقل هاتف) — مرة واحدة لكل صفحة
// add_to_cart في useCartStore.inc، و view_item / purchase في صفحات المنتج والطلب.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

type Gtag = (...args: unknown[]) => void;
const gtag = (): Gtag | undefined => (typeof window !== 'undefined' ? (window as unknown as { gtag?: Gtag }).gtag : undefined);

/** محلياً المسار يبدأ بالدومين (localhost:3000/a.mdstore.top/...) — نحذفه */
const storePath = (path: string) => {
  const first = path.split('/')[1] ?? '';
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(first) ? path.slice(first.length + 1) || '/' : path;
};

/** gtag يُحمَّل بعد الصفحة (afterInteractive) — ننتظره قليلاً */
function whenGtag(fn: (g: Gtag) => void) {
  let tries = 0;
  const tick = () => {
    const g = gtag();
    if (g) return fn(g);
    if (++tries < 20) setTimeout(tick, 500);
  };
  tick();
}

export default function GaAutoEvents() {
  const pathname = usePathname() || '/';

  // view_item_list
  useEffect(() => {
    const p = storePath(pathname);
    const search = new URLSearchParams(window.location.search);
    const list =
      search.get('search') || search.get('q') ? 'search'
      : /^\/(category|categories|collections?)(\/|$)/.test(p) || search.get('category') ? 'category'
      : p === '/' ? 'home'
      : null;
    if (!list) return;
    whenGtag((g) => g('event', 'view_item_list', { item_list_name: list }));
  }, [pathname]);

  // begin_checkout
  useEffect(() => {
    let sent = false;
    const onFocus = (e: FocusEvent) => {
      if (sent) return;
      const el = e.target as HTMLElement | null;
      if (!el || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      if ((el as HTMLInputElement).type === 'search') return;
      const form = el.closest('form');
      if (!form || !form.querySelector('input[type="tel"], input[name*="phone" i]')) return;
      sent = true;
      gtag()?.('event', 'begin_checkout', { currency: 'DZD' });
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, [pathname]);

  return null;
}
