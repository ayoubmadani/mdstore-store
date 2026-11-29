'use client';

import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { CheckCircle2, Zap, Store, Package, FileText, Bell, TrendingUp, Gift } from 'lucide-react';
import type { Plan } from '@/lib/api';

type Interval = 'month' | 'quarter' | 'semester' | 'year' | 'biennial';
const ORDER: Interval[] = ['month', 'quarter', 'semester', 'year', 'biennial'];
const MONTHS: Record<Interval, number> = { month: 1, quarter: 3, semester: 6, year: 12, biennial: 24 };

// مدد الخطة من الـ API (plan.intervals)؛ ردّ قديم بلا intervals ← شهري وسنوي
const entriesOf = (p: Plan) =>
  p.intervals ?? [
    { interval: 'month' as const, months: 1, price: Number(p.monthlyPrice), savingPercent: 0 },
    { interval: 'year' as const, months: 12, price: Number(p.yearlyPrice), savingPercent: Number(p.monthlyPrice) > 0 ? Math.round((1 - Number(p.yearlyPrice) / (Number(p.monthlyPrice) * 12)) * 100) : 0 },
  ];
const entryOf = (p: Plan, iv: Interval) => entriesOf(p).find((e) => e.interval === iv);

// التجربة المجانية: لكل خطة أيامها (trialDays يحددها الأدمن، 0 = بلا تجربة)
const trialOf = (p: Plan) => Number((p as Plan & { trialDays?: number }).trialDays) || 0;

type TFunc = ReturnType<typeof useTranslations<'plans'>>;

// -1 = بلا حد
const lim = (n?: number | null) => (n == null ? null : Number(n) < 0 ? '∞' : n);

const buildFeatureRows = (features: Plan['features'], t: TFunc) => {
  if (!features) return [];
  const rows: { icon: typeof Store | null; label: string; value: string | number | null }[] = [
    { icon: Store, label: t('feat_stores'), value: lim(features.storeNumber) },
    { icon: Package, label: t('feat_products'), value: lim(features.productNumber) },
    { icon: FileText, label: t('feat_pages'), value: lim(features.landingPageNumber) },
  ];
  const f = features as Plan['features'] & { orderNumber?: number };
  if (f.orderNumber != null) rows.push({ icon: Package, label: t('feat_orders'), value: lim(f.orderNumber) });
  if (Number(f.orderNumber) >= 0 && Number(features.commission) > 0) rows.push({ icon: TrendingUp, label: t('feat_extra_order'), value: Number(features.commission) });
  if (features.isNtfy) rows.push({ icon: Bell, label: t('feat_notifications'), value: '✓' });
  if ((features.pixelFacebookNumber ?? 0) > 0 || (features.pixelTiktokNumber ?? 0) > 0) {
    rows.push({
      icon: null,
      label: `FB ×${lim(features.pixelFacebookNumber ?? 0)} · TT ×${lim(features.pixelTiktokNumber ?? 0)}`,
      value: null,
    });
  }
  return rows;
};

export default function PlanToggle({ plans }: { plans: Plan[] }) {
  const t = useTranslations('plans');
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const [picked, setInterval] = useState<Interval>('month');

  // الأسعار تصل نصاً من الـ API ("0.00") — المقارنة بالأرقام
  const paidPlans = plans.filter((p) => Number(p.monthlyPrice) > 0);
  // «موصى بها» = الخطة المدفوعة الوسطى (الخطة المجانية لا تُبرَز)
  const featuredId = paidPlans[Math.floor((paidPlans.length - 1) / 2)]?.id;
  // المدد المعروضة: المتاحة في خطة مدفوعة واحدة على الأقل (يوقفها الأدمن أو يتركها بلا سعر)
  const periods = ORDER.filter((iv) => paidPlans.some((p) => entryOf(p, iv)));
  const interval: Interval = periods.includes(picked) ? picked : periods[0] ?? 'month';
  // شريط التجربة: «أي خطة» فقط إذا كانت كل الخطط المدفوعة فيها نفس التجربة؛ وإلا نسمّي الخطط أو نقول «بعض الخطط»
  const trialPlans = paidPlans.filter((p) => trialOf(p) > 0);
  const trialDays = [...new Set(trialPlans.map(trialOf))];
  const trialBanner = !trialPlans.length ? null
    : trialDays.length > 1 ? t('trial_banner_mixed')
    : trialPlans.length === paidPlans.length ? t('trial_banner', { days: trialDays[0] })
    : t('trial_banner_some', { names: trialPlans.map((p) => p.name).join(isRtl ? '، ' : ', '), days: trialDays[0] });
  const bestSaving = (iv: Interval) => Math.max(0, ...paidPlans.map((p) => entryOf(p, iv)?.savingPercent ?? 0));

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'}>
      {trialBanner && (
        <div className="flex justify-center mb-5">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 text-sm font-bold">
            <Gift size={16} className="shrink-0" /> {trialBanner}
          </span>
        </div>
      )}
      <div className="flex justify-center mb-10">
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-zinc-800 rounded-2xl p-1 max-w-full overflow-x-auto">
          {periods.map((iv) => (
            <button
              key={iv}
              onClick={() => setInterval(iv)}
              className={`px-4 py-2 text-sm font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap ${
                interval === iv
                  ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-400 dark:text-zinc-500'
              }`}
            >
              {t(`iv_${iv}`)}
              {iv !== 'month' && bestSaving(iv) > 0 && (
                <span className="text-[10px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-full">
                  {t('save_up_to', { pct: bestSaving(iv) })}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`max-w-5xl mx-auto grid gap-6 ${
          plans.length === 1
            ? 'grid-cols-1 max-w-sm'
            : plans.length === 2
              ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl'
              : plans.length === 4
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 max-w-6xl'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {plans.map((plan) => {
          const isFeatured = plan.id === featuredId;
          // المدة الطويلة تُعرض بما يعادلها شهرياً (12000/سنة ← 1000/شهر) مع سطر «تُدفع 12000 كل سنة»
          const entry = entryOf(plan, interval);
          const total = entry?.price ?? 0;
          const price = Math.round(total / MONTHS[interval]);
          const savings = entry?.savingPercent ?? 0;
          const featureRows = buildFeatureRows(plan.features, t);
          const isFree = Number(plan.monthlyPrice) === 0 && Number(plan.yearlyPrice) === 0;

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-[2rem] p-7 transition-all duration-300 ${
                isFeatured
                  ? 'bg-zinc-900 dark:bg-white shadow-2xl scale-[1.03]'
                  : 'bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-sm'
              }`}
            >
              {isFeatured && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-500 text-white text-[11px] font-black rounded-full shadow-lg tracking-wider">
                    <Zap size={11} /> {t('recommended')}
                  </span>
                </div>
              )}

              <div className="mb-5 mt-1">
                <p className={`text-xl font-black mb-2 ${isFeatured ? 'text-white dark:text-zinc-900' : 'text-gray-900 dark:text-white'}`}>
                  {plan.name}
                </p>
                {!isFree && trialOf(plan) > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-black">
                    <Gift size={11} /> {t('trial_badge', { days: trialOf(plan) })}
                  </span>
                )}
              </div>

              <div className="mb-2">
                <div className="flex items-baseline gap-1">
                  {isFree ? (
                    <span className={`text-4xl font-black leading-none ${isFeatured ? 'text-white dark:text-zinc-900' : 'text-gray-900 dark:text-white'}`}>
                      {t('free')}
                    </span>
                  ) : (
                    <>
                      <span className={`text-4xl font-black leading-none ${isFeatured ? 'text-white dark:text-zinc-900' : 'text-gray-900 dark:text-white'}`}>
                        {price.toLocaleString()}
                      </span>
                      <span className={`text-sm font-medium ms-1 ${isFeatured ? 'text-white/60 dark:text-zinc-500' : 'text-gray-400 dark:text-zinc-500'}`}>
                        {plan.currency} / {t('mo')}
                      </span>
                    </>
                  )}
                </div>

                {interval !== 'month' && !isFree && entry && (
                  <p className={`mt-1.5 text-xs font-medium ${isFeatured ? 'text-white/60 dark:text-zinc-500' : 'text-gray-400 dark:text-zinc-500'}`}>
                    {t('billed_period', { price: total.toLocaleString(), currency: plan.currency, period: t(`every_${interval}`) })}
                  </p>
                )}
                {!isFree && !entry && (
                  <p className="mt-1.5 text-xs font-bold text-amber-500">{t('not_offered')}</p>
                )}
                {interval !== 'month' && savings > 0 && (
                  <p className="mt-2 text-[11px] font-bold text-emerald-500">{t('save_pct', { pct: savings })}</p>
                )}
              </div>

              <div className={`border-t my-5 ${isFeatured ? 'border-white/10 dark:border-zinc-200' : 'border-gray-100 dark:border-zinc-800'}`} />

              <ul className="space-y-3 flex-1">
                {featureRows.length > 0 ? (
                  featureRows.map((row, i) => (
                    <li key={i} className="flex items-center gap-2.5">
                      {row.icon ? (
                        <row.icon size={14} className={`shrink-0 ${isFeatured ? 'text-emerald-400' : 'text-emerald-500'}`} />
                      ) : (
                        <CheckCircle2 size={14} className={`shrink-0 ${isFeatured ? 'text-emerald-400' : 'text-emerald-500'}`} />
                      )}
                      <span className={`text-sm leading-snug ${isFeatured ? 'text-white/80 dark:text-zinc-700' : 'text-gray-600 dark:text-zinc-400'}`}>
                        {row.value !== null && row.value !== '✓' ? (
                          <>
                            <strong>{row.value}</strong> {row.label}
                          </>
                        ) : (
                          row.label
                        )}
                      </span>
                    </li>
                  ))
                ) : (
                  <li className={`text-sm ${isFeatured ? 'text-white/30' : 'text-gray-300 dark:text-zinc-700'}`}>—</li>
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
