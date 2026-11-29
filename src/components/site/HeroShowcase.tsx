// لقطة حيّة للمنصة في hero الصفحة الرئيسية (بدل صورة ثابتة): لوحة الطلبات + هاتف بصفحة منتج + إشعارات.
// كلها كود (حادة على كل شاشة، تتبع اللغة والوضع الداكن). النصوص من home.json ← hero_mock.
import { Bell, BadgeCheck, Truck, ShoppingBag } from 'lucide-react';

export type HeroMock = {
  orders: string; today: string; confirm_rate: string; delivered: string;
  tab_all: string; tab_confirmed: string; tab_shipping: string;
  st_confirmed: string; st_shipping: string; st_new: string; st_delivered: string;
  new_order: string; by_sms: string; shipped: string;
  product: string; name: string; phone: string; wilaya: string; order_now: string;
  rows: { name: string; city: string }[];
};

const money = (n: number) => `${n.toLocaleString('en-US')} DA`;

const STATUS = {
  confirmed: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  shipping: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
  new: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  delivered: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
} as const;

export default function HeroShowcase({ m }: { m: HeroMock }) {
  const rows: { amount: number; status: keyof typeof STATUS; src: [string, string]; sms?: boolean }[] = [
    { amount: 3700, status: 'confirmed', src: ['FB', '#1877F2'], sms: true },
    { amount: 6399, status: 'shipping', src: ['TT', '#111111'], sms: true },
    { amount: 2450, status: 'new', src: ['IG', '#E1306C'] },
    { amount: 5200, status: 'delivered', src: ['FB', '#1877F2'] },
  ];
  const label = { confirmed: m.st_confirmed, shipping: m.st_shipping, new: m.st_new, delivered: m.st_delivered };

  return (
    <div className="md-scene relative mx-auto w-full min-w-0 max-w-[560px] select-none" aria-hidden="true">
      <style>{`
        @keyframes md-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-8px) } }
        .md-float { animation: md-float 6s ease-in-out infinite }
        .md-float-2 { animation: md-float 7s ease-in-out 1.2s infinite }
        .md-float-3 { animation: md-float 8s ease-in-out .6s infinite }
        @media (prefers-reduced-motion: reduce) { .md-float, .md-float-2, .md-float-3 { animation: none } }
        /* عمق ثلاثي الأبعاد (حاسوب): اللوحة مائلة نحو النص وتتبع الفأرة؛ الطبقات تتحرك بمقادير مختلفة.
           --mx/--my من HeroTilt. translate منفصل عن transform فلا يتعارض مع حركة الطفو. */
        @media (min-width: 1024px) and (prefers-reduced-motion: no-preference) {
          .md-scene { --side: 1; perspective: 1400px }
          [dir="rtl"] .md-scene { --side: -1 }
          .md-tilt {
            transform: rotateY(calc(var(--side) * -9deg + var(--mx, 0) * 7deg)) rotateX(calc(5deg - var(--my, 0) * 6deg));
            transition: transform .5s cubic-bezier(.2,.7,.2,1); transform-origin: center; will-change: transform;
          }
          .md-depth-1, .md-depth-2, .md-depth-3 { transition: translate .5s cubic-bezier(.2,.7,.2,1) }
          .md-depth-1 { translate: calc(var(--mx, 0) * 14px) calc(var(--my, 0) * 10px) }
          .md-depth-2 { translate: calc(var(--mx, 0) * 26px) calc(var(--my, 0) * 18px) }
          .md-depth-3 { translate: calc(var(--mx, 0) * -20px) calc(var(--my, 0) * -14px) }
        }
      `}</style>

      {/* ── نافذة لوحة التحكم ── */}
      <div className="md-tilt relative rounded-2xl border border-gray-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur shadow-2xl shadow-indigo-500/10 dark:shadow-black/40 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-gray-100 dark:border-white/5 bg-gray-50/80 dark:bg-white/[0.02]">
          <span className="flex gap-1.5" dir="ltr">
            <i className="w-2.5 h-2.5 rounded-full bg-rose-400/80" /><i className="w-2.5 h-2.5 rounded-full bg-amber-400/80" /><i className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </span>
          <span className="mx-auto px-3 py-0.5 rounded-md bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-[10px] text-gray-400" dir="ltr">app.mdstore.top</span>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <p className="font-black text-gray-900 dark:text-white">{m.orders}</p>

          <div className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2">
            {[[m.today, '48'], [m.confirm_rate, '82%'], [m.delivered, '31']].map(([k, v]) => (
              <div key={k} className="min-w-0 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-100 dark:border-white/5 px-3 py-2">
                <p className="text-[10px] text-gray-400 truncate">{k}</p>
                <p className="text-base font-black text-gray-900 dark:text-white" dir="ltr">{v}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-1.5">
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-gray-200 dark:border-white/10 text-gray-500">{m.tab_all}</span>
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-indigo-600 text-white">{m.tab_confirmed}</span>
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-gray-200 dark:border-white/10 text-gray-500">{m.tab_shipping}</span>
          </div>

          <ul className="space-y-2">
            {rows.map((r, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 dark:border-white/5 px-3 py-2.5">
                <span className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-xs font-black flex items-center justify-center">
                  {m.rows[i]?.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-gray-900 dark:text-white truncate">{m.rows[i]?.name}</span>
                    <span className="px-1 rounded text-[8px] font-black text-white" style={{ backgroundColor: r.src[1] }}>{r.src[0]}</span>
                    {r.sms && <span className="inline-flex items-center gap-0.5 px-1 rounded text-[8px] font-black text-white bg-orange-500"><BadgeCheck size={8} />SMS</span>}
                  </div>
                  <p className="text-[10px] text-gray-400 truncate">{m.rows[i]?.city}</p>
                </div>
                <span className="hidden sm:inline text-xs font-black text-emerald-600 dark:text-emerald-400" dir="ltr">{money(r.amount)}</span>
                <span className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold ${STATUS[r.status]}`}>{label[r.status]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── الهاتف: صفحة منتج بنموذج الطلب ── */}
      <div className="md-float-2 md-depth-3 hidden lg:block absolute -bottom-24 -start-[118px] w-[150px] rounded-[1.75rem] border-[5px] border-gray-900 dark:border-zinc-700 bg-white dark:bg-zinc-950 shadow-2xl shadow-black/25 overflow-hidden">
        <div className="mx-auto mt-1.5 h-1 w-10 rounded-full bg-gray-300 dark:bg-zinc-700" />
        <div className="p-2.5 space-y-2">
          <div className="aspect-[4/3] rounded-xl bg-gradient-to-br from-violet-200 via-indigo-100 to-sky-100 dark:from-violet-600/40 dark:via-indigo-600/30 dark:to-sky-600/20 flex items-center justify-center">
            <ShoppingBag className="text-indigo-600/70 dark:text-white/70" size={30} />
          </div>
          <div className="flex items-center justify-between gap-1">
            <p className="text-[10px] font-bold text-gray-900 dark:text-white truncate">{m.product}</p>
            <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 shrink-0" dir="ltr">{money(3700)}</p>
          </div>
          {[m.name, m.phone, m.wilaya].map((f) => (
            <div key={f} className="h-6 rounded-md border border-gray-200 dark:border-white/10 px-2 flex items-center text-[9px] text-gray-400">{f}</div>
          ))}
          <div className="h-7 rounded-lg bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">{m.order_now}</div>
        </div>
      </div>

      {/* ── إشعارات عائمة ── */}
      <div className="md-float md-depth-2 absolute -top-7 -start-3 sm:-start-8 flex items-center gap-2 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 shadow-xl px-3 py-2">
        <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center"><Bell size={14} /></span>
        <div>
          <p className="text-[10px] text-gray-400">{m.new_order}</p>
          <p className="text-xs font-black text-gray-900 dark:text-white" dir="ltr">{money(3700)}</p>
        </div>
      </div>

      <div className="md-float-3 md-depth-2 absolute top-[11%] -end-3 sm:-end-10 flex items-center gap-2 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 shadow-xl px-3 py-2">
        <span className="w-7 h-7 rounded-lg bg-orange-50 dark:bg-orange-500/15 text-orange-500 flex items-center justify-center"><BadgeCheck size={14} /></span>
        <p className="text-[11px] font-bold text-gray-900 dark:text-white whitespace-nowrap">{m.by_sms}</p>
      </div>

      <div className="md-float md-depth-1 absolute -bottom-6 end-4 sm:end-10 flex items-center gap-2 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 shadow-xl px-3 py-2">
        <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><Truck size={14} /></span>
        <p className="text-[11px] font-bold text-gray-900 dark:text-white whitespace-nowrap">{m.shipped}</p>
      </div>
    </div>
  );
}
