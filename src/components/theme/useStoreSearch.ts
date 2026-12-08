'use client';
// منطق بحث المنتجات في الشريط — بلا واجهة. كل ثيم يرسم الشكل ويستعمل هذا المنطق.
// يُدمج داخل حزمة الثيم عبر @/ (الثيم يبقى مستقلاً).
import { useEffect, useRef, useState } from 'react';

export type SearchHit = { id: string; slug?: string | null; name: string; price: number; orig: number; image: string };

const RECENT_MAX = 5;
const recentKey = (domain: string) => `mds-recent-search:${domain}`;

function readRecent(domain: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(recentKey(domain)) || '[]');
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, RECENT_MAX) : [];
  } catch { return []; }
}

// معاينة محلية / الدومين الرئيسي: رابط المتجر يبدأ بـ /<domain> فنحافظ عليه. على دومين المتجر لا تغيير.
export function storePath(domain: string, path: string): string {
  if (typeof window === 'undefined' || !domain) return path;
  const seg = window.location.pathname.split('/')[1] || '';
  return seg && decodeURIComponent(seg).toLowerCase() === domain.toLowerCase() ? `/${seg}${path}` : path;
}

export function hitOf(p: any): SearchHit {
  const price = Number(p?.price) || 0;
  const orig = Number(p?.priceOriginal) || 0;
  return {
    id: String(p?.id ?? ''),
    slug: p?.slug ?? null,
    name: String(p?.name ?? ''),
    price,
    orig: orig > price ? orig : 0,
    image: p?.productImage || p?.imagesProduct?.[0]?.imageUrl || '',
  };
}

// يقسم الاسم حول الكلمة المطابقة: [{ t, m }] حيث m = مطابق
export function splitMatch(name: string, q: string): { t: string; m: boolean }[] {
  const needle = q.trim();
  if (!needle) return [{ t: name, m: false }];
  const i = name.toLowerCase().indexOf(needle.toLowerCase());
  if (i < 0) return [{ t: name, m: false }];
  return [
    { t: name.slice(0, i), m: false },
    { t: name.slice(i, i + needle.length), m: true },
    { t: name.slice(i + needle.length), m: false },
  ].filter((p) => p.t);
}

export function useStoreSearch({ apiUrl, domain, min = 2, delay = 300, limit = 6 }: { apiUrl: string; domain: string; min?: number; delay?: number; limit?: number }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(''); // آخر كلمة وصلت نتائجها
  const [recent, setRecent] = useState<string[]>([]);
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => { if (domain) setRecent(readRecent(domain)); }, [domain]);

  useEffect(() => {
    const term = q.trim();
    ctrl.current?.abort();
    if (term.length < min) { setHits([]); setTotal(0); setLoading(false); setSearched(''); return; }
    setLoading(true);
    const id = setTimeout(async () => {
      const c = new AbortController();
      ctrl.current = c;
      try {
        const r = await fetch(`${apiUrl}/products/public/${encodeURIComponent(domain)}?search=${encodeURIComponent(term)}`, { signal: c.signal });
        const data = await r.json();
        const list: any[] = Array.isArray(data?.products) ? data.products : [];
        setHits(list.slice(0, limit).map(hitOf));
        setTotal(Number(data?.total) || list.length);
        setSearched(term);
        setLoading(false);
      } catch (e: any) {
        if (e?.name !== 'AbortError') { setHits([]); setTotal(0); setSearched(term); setLoading(false); }
      }
    }, delay);
    return () => clearTimeout(id);
  }, [q, domain, apiUrl, min, delay, limit]);

  const remember = (term: string) => {
    const v = term.trim();
    if (!v) return;
    const next = [v, ...recent.filter((s) => s.toLowerCase() !== v.toLowerCase())].slice(0, RECENT_MAX);
    setRecent(next);
    try { localStorage.setItem(recentKey(domain), JSON.stringify(next)); } catch { /* تصفح خاص */ }
  };
  const clearRecent = () => {
    setRecent([]);
    try { localStorage.removeItem(recentKey(domain)); } catch { /* تصفح خاص */ }
  };

  const term = q.trim();
  return {
    q, setQ, hits, total, loading,
    ready: term.length >= min && searched === term && !loading, // النتائج الحالية تخص ما هو مكتوب
    active: term.length >= min,
    recent, remember, clearRecent,
  };
}
