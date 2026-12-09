'use client';
// المتصفح: يحمّل كود الثيم (وسم <script> — بلا eval) ثم يفعّل HTML الخادم (hydrate) بنفس الخصائص.
// require الثيم: react و react/jsx-runtime و @mdstore/sdk (نسخة المتصفح الحقيقية: السلة والطلب).
import * as React from 'react';
import * as JSX from 'react/jsx-runtime';
import { useEffect, useRef } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import axios from 'axios';
import { createSdk } from './sdk/index.ts';
import type { PageProps, StoreInfo } from './contract.ts';
import { usePixel } from '@/Hook/pixel-provider';

type Define = (id: string, factory: (require: (n: string) => unknown, module: { exports: any }, exports: any) => void) => void;
declare global { interface Window { __mdsDefine?: Define; __mdsThemes?: Record<string, any> } }

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

function loadTheme(src: string, id: string, req: (n: string) => unknown): Promise<any> {
  const reg = (window.__mdsThemes ??= {});
  if (reg[id]) return Promise.resolve(reg[id]);
  window.__mdsDefine = (vid, factory) => { const module = { exports: {} as any }; factory(req, module, module.exports); reg[vid] = module.exports; };
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = () => (reg[id] ? resolve(reg[id]) : reject(new Error('theme did not register')));
    s.onerror = () => reject(new Error('theme script failed'));
    document.head.appendChild(s);
  });
}

export default function CodeThemeClient(p: { storeId: string; vid: string; userId: string; page: string; props: PageProps; base: string; isSuccess: boolean }) {
  const root = useRef<Root | null>(null);
  const { trackPurchase } = usePixel();

  useEffect(() => {
    const store: StoreInfo = p.props.store;
    const sdk = createSdk({
      store, userId: p.userId, base: p.base,
      http: async (method, path, body) => {
        const r = await axios.request({ method, url: `${API}${path}`, data: body, validateStatus: () => true });
        if (r.status >= 400) { const e: any = new Error(`HTTP ${r.status}`); e.response = r; throw e; }
        return { status: r.status, data: r.data };
      },
      kv: window.localStorage,
      go: (path) => { window.location.href = `${p.base}${path}`; },
      pixel: (event, data) => {
        const w = window as any;
        try { w.fbq?.('track', event, data); } catch { /* */ }
        try { w.gtag?.('event', event === 'AddToCart' ? 'add_to_cart' : event === 'ViewContent' ? 'view_item' : 'begin_checkout', data); } catch { /* */ }
      },
    });
    const modules: Record<string, unknown> = { 'react': React, 'react/jsx-runtime': JSX, '@mdstore/sdk': sdk };
    const req = (n: string) => { if (n in modules) return modules[n]; throw new Error(`module not available: ${n}`); };

    let cancelled = false;
    loadTheme(`/api/code-theme/${p.storeId}/${p.vid}`, p.vid, req).then((theme) => {
      const el = document.getElementById('mds-code-root');
      if (cancelled || !el || root.current) return;
      const Page = theme[p.page] ?? theme.NotFound;
      root.current = hydrateRoot(el, React.createElement(theme.Layout, { store, path: p.props.path, children: React.createElement(Page, p.props) }), {
        onRecoverableError: () => { /* اختلاف بسيط بين الخادم والمتصفح (مثلاً عدد السلة) — React يعيد الرسم */ },
      });
    }).catch(() => { /* الصفحة تبقى كما رسمها الخادم (بلا تفاعل) */ });

    // صفحة النجاح: حدث الشراء من آخر طلب (يحفظه order.place)
    if (p.isSuccess) {
      const last = sdk.order.last();
      const key = `md_purchase_sent:${last?.id}`;
      if (last && !sessionStorage.getItem(key)) { trackPurchase(last.total, store.currency, last.id); sessionStorage.setItem(key, '1'); }
    }
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
