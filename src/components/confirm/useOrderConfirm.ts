'use client';

// منطق صفحة تأكيد الطلب ({دومين المتجر}/confirm/{token} — رابط رسالة SMS)، مشترك بين الصفحة المشتركة
// وصفحات الثيمات (@mdstore/theme-kit). الثيم يرسم الشكل فقط (export function Confirm)، والـ API يقرر:
// يتحقق من الرمز ومن أن الطلب ما زال مفتوحاً، ويغيّر الحالة ويكتب الملاحظة في سجل الطلب.

import { useCallback, useEffect, useMemo, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

export type ConfirmAction = 'confirm' | 'cancel' | 'postpone';
export type ConfirmView = {
  store: { name: string; logo: string | null; phone: string | null; whatsapp: string | null };
  order: {
    customerName: string;
    items: { name: string; quantity: number }[];
    total: number;
    status: string;
    postponedUntil: string | null;
    createdAt?: string;
  };
  lastAction: ConfirmAction | null;
  canAct: boolean;
  cancelReasons: string[];
};

const STRINGS = {
  ar: {
    dir: 'rtl' as const,
    title: 'تأكيد الطلب', hello: 'مرحباً {name} 👋', summary: 'ملخص طلبك', total: 'المبلغ الإجمالي', currency: 'دج',
    confirm: 'تأكيد الطلب', postpone: 'تأجيل الطلب', cancel: 'إلغاء الطلب',
    note: 'ملاحظة (اختياري)', notePh: 'مثال: اتصلوا بعد الساعة 5 مساءً',
    date: 'تاريخ الاستلام المناسب', reason: 'سبب الإلغاء', send: 'إرسال', back: 'رجوع',
    reasons: { changed_mind: 'غيّرت رأيي', price: 'السعر مرتفع', delay: 'مدة التوصيل طويلة', duplicate: 'طلبت مرتين بالخطأ', other: 'سبب آخر' } as Record<string, string>,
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
    dir: 'ltr' as const,
    title: 'Confirmation de commande', hello: 'Bonjour {name} 👋', summary: 'Récapitulatif de votre commande', total: 'Total', currency: 'DA',
    confirm: 'Confirmer la commande', postpone: 'Reporter', cancel: 'Annuler la commande',
    note: 'Remarque (facultatif)', notePh: 'Ex : appelez après 17h',
    date: 'Date de réception souhaitée', reason: "Motif d'annulation", send: 'Envoyer', back: 'Retour',
    reasons: { changed_mind: "J'ai changé d'avis", price: 'Prix trop élevé', delay: 'Délai de livraison trop long', duplicate: 'Commande en double', other: 'Autre motif' } as Record<string, string>,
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
    dir: 'ltr' as const,
    title: 'Order confirmation', hello: 'Hello {name} 👋', summary: 'Your order', total: 'Total', currency: 'DZD',
    confirm: 'Confirm order', postpone: 'Postpone', cancel: 'Cancel order',
    note: 'Note (optional)', notePh: 'e.g. call after 5 pm',
    date: 'Preferred delivery date', reason: 'Reason for cancelling', send: 'Send', back: 'Back',
    reasons: { changed_mind: 'I changed my mind', price: 'Price too high', delay: 'Delivery takes too long', duplicate: 'Ordered twice by mistake', other: 'Other reason' } as Record<string, string>,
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

export type ConfirmStrings = (typeof STRINGS)[keyof typeof STRINGS];

/** نصوص صفحة التأكيد حسب لغة المتجر (ar افتراضياً) */
export function confirmStrings(language?: string | null): ConfirmStrings {
  return STRINGS[(language as keyof typeof STRINGS)] ?? STRINGS.ar;
}

const isoDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

/**
 * كل منطق صفحة التأكيد — الثيم يرسم:
 *   const c = useOrderConfirm({ token, store })
 *   c.loading · c.fatal · c.data (store/order/canAct/cancelReasons) · c.t (النصوص) · c.money(n)
 *   c.mode · c.open('confirm'|'postpone'|'cancel') · c.close()
 *   c.note/setNote · c.reason/setReason · c.date/setDate · c.dateMin · c.dateMax
 *   c.submit() · c.sending · c.error · c.doneText · c.statusText
 *   c.telHref · c.whatsappHref (null إن لم يوجد رقم)
 */
export function useOrderConfirm({ token, store }: { token: string; store?: { language?: string | null } | null }) {
  const t = confirmStrings(store?.language);

  const [data, setData] = useState<ConfirmView | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [mode, setMode] = useState<ConfirmAction | null>(null);
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(isoDay(1));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ConfirmAction | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`${API_URL}/order-confirm/${encodeURIComponent(token)}`)
      .then(async (r) => {
        if (r.status === 410) throw new Error(t.expired);
        if (!r.ok) throw new Error(t.notFound);
        const body = (await r.json()) as ConfirmView;
        if (alive) setData(body);
      })
      .catch((e: Error) => alive && setFatal(e.message || t.notFound));
    return () => { alive = false; };
  }, [token, t.expired, t.notFound]);

  const open = useCallback((m: ConfirmAction) => { setMode(m); setError(null); }, []);
  const close = useCallback(() => { setMode(null); setError(null); }, []);

  const submit = useCallback(async () => {
    if (!mode) return;
    if (mode === 'cancel' && !reason) return setError(t.needReason);
    if (mode === 'postpone' && !date) return setError(t.needDate);
    setSending(true);
    setError(null);
    try {
      const r = await fetch(`${API_URL}/order-confirm/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          note,
          reason: mode === 'cancel' ? reason : undefined,
          date: mode === 'postpone' ? date : undefined,
        }),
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
  }, [mode, reason, date, note, token, t]);

  const lang = store?.language || 'ar';
  const doneText = useMemo(() => {
    if (!done || !data) return null;
    const when = data.order.postponedUntil ? new Date(data.order.postponedUntil).toLocaleDateString(lang) : '';
    return t.done[done].replace('{date}', when);
  }, [done, data, lang, t]);

  const statusText = data && !data.canAct ? t.status[data.order.status] ?? null : null;

  const phone = data?.store.phone || null;
  const wa = data?.store.whatsapp?.replace(/\D/g, '') || '';
  const waIntl = /^0[567]\d{8}$/.test(wa) ? `213${wa.slice(1)}` : wa;

  return {
    t,
    loading: !data && !fatal,
    fatal,
    data,
    money: (n: number) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${t.currency}`,
    mode, open, close,
    note, setNote,
    reason, setReason,
    date, setDate, dateMin: isoDay(1), dateMax: isoDay(30),
    submit, sending, error,
    doneText, statusText,
    telHref: phone ? `tel:${phone}` : null,
    whatsappHref: waIntl.length >= 8 ? `https://wa.me/${waIntl}` : null,
  };
}
