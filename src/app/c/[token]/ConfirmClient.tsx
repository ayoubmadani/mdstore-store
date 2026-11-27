'use client';

import { useEffect, useMemo, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

type Action = 'confirm' | 'cancel' | 'postpone';
type View = {
  store: { name: string; logo: string | null; phone: string | null; whatsapp: string | null };
  order: {
    customerName: string;
    items: { name: string; quantity: number }[];
    total: number;
    status: string;
    postponedUntil: string | null;
  };
  lastAction: Action | null;
  canAct: boolean;
  cancelReasons: string[];
};

const T = {
  ar: {
    hello: 'مرحباً {name} 👋', summary: 'ملخص طلبك', total: 'المبلغ الإجمالي', currency: 'دج',
    confirm: 'تأكيد الطلب', postpone: 'تأجيل الطلب', cancel: 'إلغاء الطلب',
    note: 'ملاحظة (اختياري)', notePh: 'مثال: اتصلوا بعد الساعة 5 مساءً',
    date: 'تاريخ الاستلام المناسب', reason: 'سبب الإلغاء', send: 'إرسال', back: 'رجوع',
    reasons: { changed_mind: 'غيّرت رأيي', price: 'السعر مرتفع', delay: 'مدة التوصيل طويلة', duplicate: 'طلبت مرتين بالخطأ', other: 'سبب آخر' },
    done: {
      confirm: '✅ شكراً! تم تأكيد طلبك وسيتم تجهيزه للشحن.',
      postpone: '📅 تم تأجيل طلبك إلى {date}.',
      cancel: 'تم إلغاء طلبك. نتمنى خدمتك في مرة قادمة.',
    },
    status: {
      confirmed: '✅ طلبك مؤكد.', shipping: '🚚 طلبك في الطريق إليك.', delivered: '📦 تم تسليم طلبك.',
      cancelled: 'هذا الطلب ملغى.', returned: 'هذا الطلب مُرجَع.',
    } as Record<string, string>,
    change: 'يمكنك تغيير اختيارك ما دام الطلب لم يُعالَج.',
    contact: 'للاستفسار تواصل مع المتجر', call: 'اتصال', whatsapp: 'واتساب',
    expired: 'انتهت صلاحية هذا الرابط. تواصل مع المتجر مباشرة.', notFound: 'الرابط غير صحيح.', error: 'حدث خطأ، حاول مرة أخرى.',
    needReason: 'اختر سبب الإلغاء', needDate: 'اختر تاريخاً بين الغد و30 يوماً',
  },
  fr: {
    hello: 'Bonjour {name} 👋', summary: 'Récapitulatif de votre commande', total: 'Total', currency: 'DA',
    confirm: 'Confirmer la commande', postpone: 'Reporter', cancel: 'Annuler la commande',
    note: 'Remarque (facultatif)', notePh: 'Ex : appelez après 17h',
    date: 'Date de réception souhaitée', reason: "Motif d'annulation", send: 'Envoyer', back: 'Retour',
    reasons: { changed_mind: "J'ai changé d'avis", price: 'Prix trop élevé', delay: 'Délai de livraison trop long', duplicate: 'Commande en double', other: 'Autre motif' },
    done: {
      confirm: '✅ Merci ! Votre commande est confirmée et sera préparée.',
      postpone: '📅 Votre commande est reportée au {date}.',
      cancel: 'Votre commande est annulée.',
    },
    status: {
      confirmed: '✅ Votre commande est confirmée.', shipping: '🚚 Votre commande est en route.', delivered: '📦 Commande livrée.',
      cancelled: 'Cette commande est annulée.', returned: 'Cette commande est retournée.',
    } as Record<string, string>,
    change: 'Vous pouvez changer votre choix tant que la commande n’est pas traitée.',
    contact: 'Une question ? Contactez la boutique', call: 'Appeler', whatsapp: 'WhatsApp',
    expired: 'Ce lien a expiré. Contactez la boutique.', notFound: 'Lien invalide.', error: 'Une erreur est survenue, réessayez.',
    needReason: 'Choisissez un motif', needDate: 'Choisissez une date entre demain et 30 jours',
  },
  en: {
    hello: 'Hello {name} 👋', summary: 'Your order', total: 'Total', currency: 'DZD',
    confirm: 'Confirm order', postpone: 'Postpone', cancel: 'Cancel order',
    note: 'Note (optional)', notePh: 'e.g. call after 5 pm',
    date: 'Preferred delivery date', reason: 'Reason for cancelling', send: 'Send', back: 'Back',
    reasons: { changed_mind: 'I changed my mind', price: 'Price too high', delay: 'Delivery takes too long', duplicate: 'Ordered twice by mistake', other: 'Other reason' },
    done: {
      confirm: '✅ Thank you! Your order is confirmed.',
      postpone: '📅 Your order is postponed to {date}.',
      cancel: 'Your order is cancelled.',
    },
    status: {
      confirmed: '✅ Your order is confirmed.', shipping: '🚚 Your order is on its way.', delivered: '📦 Order delivered.',
      cancelled: 'This order is cancelled.', returned: 'This order was returned.',
    } as Record<string, string>,
    change: 'You can change your choice until the order is processed.',
    contact: 'Questions? Contact the store', call: 'Call', whatsapp: 'WhatsApp',
    expired: 'This link has expired. Please contact the store.', notFound: 'Invalid link.', error: 'Something went wrong, try again.',
    needReason: 'Choose a reason', needDate: 'Pick a date between tomorrow and 30 days',
  },
};

const fmtAmount = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const isoDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};
const waLink = (num: string) => {
  const digits = num.replace(/\D/g, '');
  const intl = /^0[567]\d{8}$/.test(digits) ? `213${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
};

export default function ConfirmClient({ token, locale }: { token: string; locale: string }) {
  const t = T[(locale as keyof typeof T)] ?? T.ar;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const [data, setData] = useState<View | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [mode, setMode] = useState<Action | null>(null);
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(isoDay(1));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Action | null>(null);

  useEffect(() => {
    fetch(`${API}/order-confirm/${encodeURIComponent(token)}`)
      .then(async (r) => {
        if (r.status === 410) throw new Error(t.expired);
        if (!r.ok) throw new Error(t.notFound);
        setData(await r.json());
      })
      .catch((e) => setFatal(e.message || t.notFound));
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!mode) return;
    if (mode === 'cancel' && !reason) return setError(t.needReason);
    if (mode === 'postpone' && !date) return setError(t.needDate);
    setSending(true);
    setError(null);
    try {
      const r = await fetch(`${API}/order-confirm/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: mode, note, reason: mode === 'cancel' ? reason : undefined, date: mode === 'postpone' ? date : undefined }),
      });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(body?.message === 'date' ? t.needDate : t.error);
      }
      setData(await r.json());
      setDone(mode);
      setMode(null);
      setNote('');
    } catch (e) {
      setError((e as Error)?.message || t.error);
    } finally {
      setSending(false);
    }
  };

  const doneText = useMemo(() => {
    if (!done || !data) return null;
    const when = data.order.postponedUntil ? new Date(data.order.postponedUntil).toLocaleDateString(locale) : '';
    return t.done[done].replace('{date}', when);
  }, [done, data, locale, t]);

  const card = 'bg-white rounded-2xl shadow-sm border border-gray-100 p-5';

  if (fatal) {
    return (
      <main dir={dir} className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <p className={`${card} text-center text-gray-700 max-w-sm`}>{fatal}</p>
      </main>
    );
  }
  if (!data) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-4 border-gray-200 border-t-gray-600 animate-spin" />
      </main>
    );
  }

  const { store, order } = data;
  const statusText = !data.canAct ? t.status[order.status] : null;

  return (
    <main dir={dir} className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* المتجر */}
        <div className="flex items-center gap-3">
          {store.logo
            ? <img src={store.logo} alt="" className="h-12 w-12 rounded-xl object-contain bg-white border border-gray-100" />
            : <div className="h-12 w-12 rounded-xl bg-gray-900 text-white flex items-center justify-center text-xl font-black">{store.name.slice(0, 1)}</div>}
          <p className="text-lg font-black text-gray-900">{store.name}</p>
        </div>

        {/* الطلب */}
        <section className={card}>
          <p className="text-base font-black text-gray-900">{t.hello.replace('{name}', order.customerName || '')}</p>
          <p className="text-xs text-gray-500 mt-1">{t.summary}</p>
          <ul className="mt-3 divide-y divide-gray-100">
            {order.items.map((it, i) => (
              <li key={i} className="py-2 flex justify-between gap-3 text-sm">
                <span className="text-gray-800">{it.name}</span>
                <span className="text-gray-500 shrink-0" dir="ltr">× {it.quantity}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between text-sm font-black">
            <span>{t.total}</span>
            <span dir="ltr">{fmtAmount(order.total)} {t.currency}</span>
          </div>
        </section>

        {doneText && <p className="p-4 rounded-2xl bg-emerald-50 text-emerald-800 text-sm font-bold">{doneText}</p>}
        {statusText && <p className="p-4 rounded-2xl bg-gray-100 text-gray-800 text-sm font-bold">{statusText}</p>}

        {/* القرار */}
        {data.canAct && !mode && (
          <section className="space-y-2">
            <button onClick={() => { setMode('confirm'); setError(null); }} className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-black">
              ✅ {t.confirm}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => { setMode('postpone'); setError(null); }} className="py-3 rounded-2xl bg-amber-100 text-amber-900 text-sm font-black">
                📅 {t.postpone}
              </button>
              <button onClick={() => { setMode('cancel'); setError(null); }} className="py-3 rounded-2xl bg-white border border-red-200 text-red-600 text-sm font-black">
                ✕ {t.cancel}
              </button>
            </div>
            {data.lastAction && <p className="text-[11px] text-gray-500 text-center">{t.change}</p>}
          </section>
        )}

        {data.canAct && mode && (
          <section className={`${card} space-y-3`}>
            <p className="font-black text-gray-900">
              {mode === 'confirm' ? `✅ ${t.confirm}` : mode === 'postpone' ? `📅 ${t.postpone}` : `✕ ${t.cancel}`}
            </p>

            {mode === 'cancel' && (
              <fieldset className="space-y-2">
                <legend className="text-xs text-gray-500 mb-1">{t.reason}</legend>
                {data.cancelReasons.map((r) => (
                  <label key={r} className={`flex items-center gap-2 p-3 rounded-xl border text-sm cursor-pointer ${reason === r ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}>
                    <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
                    {(t.reasons as Record<string, string>)[r] ?? r}
                  </label>
                ))}
              </fieldset>
            )}

            {mode === 'postpone' && (
              <label className="block text-xs text-gray-500">
                {t.date}
                <input
                  type="date"
                  value={date}
                  min={isoDay(1)}
                  max={isoDay(30)}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full p-3 rounded-xl border border-gray-200 text-base text-gray-900"
                />
              </label>
            )}

            <label className="block text-xs text-gray-500">
              {t.note}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                rows={2}
                placeholder={t.notePh}
                className="mt-1 w-full p-3 rounded-xl border border-gray-200 text-sm text-gray-900"
              />
            </label>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex gap-2">
              <button
                onClick={submit}
                disabled={sending}
                className={`flex-1 py-3 rounded-xl text-white font-black disabled:opacity-60 ${mode === 'cancel' ? 'bg-red-600' : mode === 'postpone' ? 'bg-amber-600' : 'bg-emerald-600'}`}
              >
                {sending ? '…' : t.send}
              </button>
              <button onClick={() => { setMode(null); setError(null); }} className="px-5 py-3 rounded-xl bg-gray-100 text-gray-700 font-bold">
                {t.back}
              </button>
            </div>
          </section>
        )}

        {/* الاستفسار */}
        {(store.phone || store.whatsapp) && (
          <section className={`${card} space-y-3`}>
            <p className="text-sm font-black text-gray-900">{t.contact}</p>
            <div className="flex gap-2">
              {store.phone && (
                <a href={`tel:${store.phone}`} className="flex-1 py-3 rounded-xl bg-gray-900 text-white text-sm font-black text-center">
                  📞 {t.call} <span dir="ltr">{store.phone}</span>
                </a>
              )}
              {store.whatsapp && (
                <a href={waLink(store.whatsapp)} target="_blank" rel="noreferrer" className="flex-1 py-3 rounded-xl bg-[#25D366] text-white text-sm font-black text-center">
                  {t.whatsapp}
                </a>
              )}
            </div>
          </section>
        )}

        <p className="text-center text-[10px] text-gray-400">MD Store</p>
      </div>
    </main>
  );
}
