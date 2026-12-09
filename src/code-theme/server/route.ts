// رابط الزائر ← رابط من خريطة الثيم (manifest.routes). الثابت أولى من :param ("/collections/sale" قبل "/collections/:slug").
import type { RouteDef } from '../contract.ts';

export type Match = { route: RouteDef; params: Record<string, string> };

const parts = (p: string) => p.split('/').filter(Boolean);

export function matchRoute(routes: RouteDef[], segments: string[] = []): Match | null {
  const segs = segments.map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  let best: { m: Match; score: number } | null = null;
  for (const route of routes) {
    const ps = parts(route.path);
    if (ps.length !== segs.length) continue;
    const params: Record<string, string> = {};
    let score = 0;
    let ok = true;
    for (let i = 0; i < ps.length; i++) {
      if (ps[i].startsWith(':')) { if (!segs[i]) { ok = false; break; } params[ps[i].slice(1)] = segs[i]; }
      else if (ps[i] === segs[i]) score += 1;
      else { ok = false; break; }
    }
    if (ok && (!best || score > best.score)) best = { m: { route, params }, score };
  }
  return best?.m ?? null;
}

/** قيمة معامل في طلب البيانات: ':x' من الرابط، '?x' من الـ query، وإلا كما هي */
export function paramValue(v: unknown, params: Record<string, string>, query: Record<string, string>): string {
  const s = String(v ?? '');
  if (s.startsWith(':')) return params[s.slice(1)] ?? '';
  if (s.startsWith('?')) return query[s.slice(1)] ?? '';
  return s;
}
