'use client';

import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@/Hook/store-provider';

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

export default function ConfirmClient({ token }: { token: string }) {
  // داخل ثيم المتجر: لغة المتجر ولونه
  const { store: themeStore } = useStore() as { store: { language?: string; design?: { primaryColor?: string } } | null };
  const lang = themeStore?.language ?? 'ar';
  const locale = ['ar', 'fr', 'en'].includes(lang) ? lang : 'ar';
  const primary = themeStore?.design?.primaryColor || '#059669';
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

  // CSS خاص بالصفحة (بلا Tailwind): ثيمات المتاجر فيها reset عام (* { margin:0; padding:0 })
  // يغلب أدوات Tailwind (هي داخل @layer) — هنا قواعد عادية بمحدِّد .mdc أقوى من *
  const css = `
.mdc{box-sizing:border-box;padding:24px 16px 40px;font-family:inherit;color:#111827}
.mdc *{box-sizing:border-box}
.mdc .mdc-wrap{max-width:460px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.mdc .mdc-card{background:#fff;border:1px solid #eef0f3;border-radius:18px;padding:18px;box-shadow:0 1px 3px rgba(0,0,0,.05);display:flex;flex-direction:column;gap:10px}
.mdc .mdc-hello{font-size:17px;font-weight:800;margin:0}
.mdc .mdc-muted{font-size:12px;color:#6b7280;margin:0}
.mdc .mdc-items{list-style:none;margin:0;padding:0}
.mdc .mdc-items li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #f1f2f4;font-size:14px;line-height:1.5}
.mdc .mdc-items li:last-child{border-bottom:0}
.mdc .mdc-qty{color:#6b7280;flex-shrink:0}
.mdc .mdc-total{display:flex;justify-content:space-between;border-top:1px solid #eef0f3;padding-top:12px;font-size:15px;font-weight:800}
.mdc .mdc-banner{margin:0;padding:14px 16px;border-radius:16px;font-size:14px;font-weight:700;line-height:1.6}
.mdc .mdc-ok{background:#ecfdf5;color:#065f46}
.mdc .mdc-info{background:#f3f4f6;color:#1f2937}
.mdc .mdc-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:0;border-radius:16px;padding:15px 12px;font-size:15px;font-weight:800;cursor:pointer;text-decoration:none;font-family:inherit;line-height:1.2}
.mdc .mdc-btn:disabled{opacity:.6;cursor:default}
.mdc .mdc-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mdc .mdc-flex{display:flex;gap:10px}
.mdc .mdc-confirm{color:#fff;font-size:17px;padding:17px 12px}
.mdc .mdc-postpone{background:#fef3c7;color:#92400e}
.mdc .mdc-cancel{background:#fff;color:#dc2626;border:1.5px solid #fecaca}
.mdc .mdc-back{background:#f3f4f6;color:#374151;width:auto;padding:13px 20px}
.mdc .mdc-dark{background:#111827;color:#fff;font-size:14px}
.mdc .mdc-wa{background:#25D366;color:#fff;font-size:14px}
.mdc .mdc-title{font-size:16px;font-weight:800;margin:0}
.mdc .mdc-label{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#6b7280}
.mdc .mdc-input{width:100%;padding:12px;border:1px solid #e5e7eb;border-radius:12px;font-size:15px;color:#111827;background:#fff;font-family:inherit}
.mdc .mdc-reason{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #e5e7eb;border-radius:12px;font-size:14px;cursor:pointer}
.mdc .mdc-reason.on{border-color:#f87171;background:#fef2f2}
.mdc .mdc-error{color:#dc2626;font-size:13px;margin:0}
.mdc .mdc-hint{font-size:11px;color:#6b7280;text-align:center;margin:0}
.mdc .mdc-spin{width:32px;height:32px;border-radius:50%;border:4px solid #e5e7eb;border-top-color:#4b5563;animation:mdcspin 1s linear infinite;margin:60px auto}
@keyframes mdcspin{to{transform:rotate(360deg)}}
`;

  if (fatal) {
    return (
      <main dir={dir} className="mdc"><style>{css}</style>
        <div className="mdc-wrap"><p className="mdc-banner mdc-info" style={{ textAlign: 'center' }}>{fatal}</p></div>
      </main>
    );
  }
  if (!data) {
    return <main className="mdc"><style>{css}</style><div className="mdc-spin" /></main>;
  }

  const { store, order } = data;
  const statusText = !data.canAct ? t.status[order.status] : null;

  return (
    <main dir={dir} className="mdc">
      <style>{css}</style>
      <div className="mdc-wrap">
        {/* الطلب */}
        <section className="mdc-card">
          <p className="mdc-hello">{t.hello.replace('{name}', order.customerName || '')}</p>
          <p className="mdc-muted">{t.summary}</p>
          <ul className="mdc-items">
            {order.items.map((it, i) => (
              <li key={i}>
                <span>{it.name}</span>
                <span className="mdc-qty" dir="ltr">× {it.quantity}</span>
              </li>
            ))}
          </ul>
          <div className="mdc-total">
            <span>{t.total}</span>
            <span dir="ltr">{fmtAmount(order.total)} {t.currency}</span>
          </div>
        </section>

        {doneText && <p className="mdc-banner mdc-ok">{doneText}</p>}
        {statusText && <p className="mdc-banner mdc-info">{statusText}</p>}

        {/* القرار */}
        {data.canAct && !mode && (
          <>
            <button className="mdc-btn mdc-confirm" style={{ backgroundColor: primary }} onClick={() => { setMode('confirm'); setError(null); }}>
              ✅ {t.confirm}
            </button>
            <div className="mdc-row">
              <button className="mdc-btn mdc-postpone" onClick={() => { setMode('postpone'); setError(null); }}>📅 {t.postpone}</button>
              <button className="mdc-btn mdc-cancel" onClick={() => { setMode('cancel'); setError(null); }}>✕ {t.cancel}</button>
            </div>
            {data.lastAction && <p className="mdc-hint">{t.change}</p>}
          </>
        )}

        {data.canAct && mode && (
          <section className="mdc-card">
            <p className="mdc-title">
              {mode === 'confirm' ? `✅ ${t.confirm}` : mode === 'postpone' ? `📅 ${t.postpone}` : `✕ ${t.cancel}`}
            </p>

            {mode === 'cancel' && (
              <div className="mdc-label">
                {t.reason}
                {data.cancelReasons.map((r) => (
                  <label key={r} className={`mdc-reason${reason === r ? ' on' : ''}`}>
                    <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
                    {(t.reasons as Record<string, string>)[r] ?? r}
                  </label>
                ))}
              </div>
            )}

            {mode === 'postpone' && (
              <label className="mdc-label">
                {t.date}
                <input type="date" className="mdc-input" value={date} min={isoDay(1)} max={isoDay(30)} onChange={(e) => setDate(e.target.value)} />
              </label>
            )}

            <label className="mdc-label">
              {t.note}
              <textarea className="mdc-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} placeholder={t.notePh} />
            </label>

            {error && <p className="mdc-error">{error}</p>}

            <div className="mdc-flex">
              <button
                className="mdc-btn"
                onClick={submit}
                disabled={sending}
                style={{ color: '#fff', backgroundColor: mode === 'cancel' ? '#dc2626' : mode === 'postpone' ? '#d97706' : primary }}
              >
                {sending ? '…' : t.send}
              </button>
              <button className="mdc-btn mdc-back" onClick={() => { setMode(null); setError(null); }}>{t.back}</button>
            </div>
          </section>
        )}

        {/* الاستفسار */}
        {(store.phone || store.whatsapp) && (
          <section className="mdc-card">
            <p className="mdc-title" style={{ fontSize: 14 }}>{t.contact}</p>
            <div className="mdc-flex">
              {store.phone && (
                <a className="mdc-btn mdc-dark" href={`tel:${store.phone}`}>📞 {t.call} <span dir="ltr">{store.phone}</span></a>
              )}
              {store.whatsapp && (
                <a className="mdc-btn mdc-wa" href={waLink(store.whatsapp)} target="_blank" rel="noreferrer">{t.whatsapp}</a>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
