'use client';

// منطق صفحة تأكيد الطلب ({دومين المتجر}/confirm/{token} — رابط رسالة SMS)، مشترك بين الصفحة المشتركة
// وصفحات الثيمات (@mdstore/theme-kit). الثيم يرسم الشكل فقط (export function Confirm)، والـ API يقرر:
// يتحقق من الرمز ومن أن الطلب ما زال مفتوحاً، ويغيّر الحالة ويكتب الملاحظة في سجل الطلب.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { confirmStrings } from './confirmStrings';

export { confirmStrings } from './confirmStrings';
export type { ConfirmStrings } from './confirmStrings';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

export type ConfirmAction = 'confirm' | 'cancel' | 'postpone';
export type ConfirmView = {
  store: { name: string; logo: string | null; phone: string | null; whatsapp: string | null };
  order: {
    customerName: string;
    items: { name: string; quantity: number; price: number | null }[];
    count: number;     // عدد القطع
    subtotal: number;  // مجموع المنتجات
    shipping: number;  // تكلفة التوصيل
    isDigital?: boolean;
    total: number;     // الإجمالي = المنتجات + التوصيل
    status: string;
    postponedUntil: string | null;
    createdAt?: string;
  };
  lastAction: ConfirmAction | null;
  canAct: boolean;
  canNote?: boolean; // بعد تأكيد الزبون وقبل الشحن (API أقدم: غير موجود ← لا خانة ملاحظة)
  cancelReasons: string[];
};

const isoDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

/**
 * كل منطق صفحة التأكيد — الثيم يرسم:
 *   const c = useOrderConfirm({ token, store })
 *   c.loading · c.fatal · c.data (store/order/canAct/cancelReasons) · c.t (النصوص) · c.money(n)
 *   c.mode · c.open('postpone'|'cancel') · c.close()
 *   c.note/setNote · c.reason/setReason · c.date/setDate · c.dateMin · c.dateMax
 *   c.confirmNow() يؤكد بضغطة واحدة، ثم ملاحظة اختيارية: c.canNote · c.sendNote() · c.noteSent
 *   c.open('postpone'|'cancel') ثم c.submit() · c.sending · c.error · c.doneText · c.statusText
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
  const [noteSent, setNoteSent] = useState(false);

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

  const post = useCallback(async (body: Record<string, unknown>) => {
    setSending(true);
    setError(null);
    try {
      const r = await fetch(`${API_URL}/order-confirm/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        throw new Error(err?.message === 'date' ? t.needDate : t.error);
      }
      setData(await r.json());
      setNote('');
      return true;
    } catch (e) {
      setError((e as Error)?.message || t.error);
      return false;
    } finally {
      setSending(false);
    }
  }, [token, t]);

  // ضغطة واحدة تؤكد الطلب — الملاحظة اختيارية بعده (sendNote)
  const confirmNow = useCallback(async () => {
    if (sending) return;
    if (await post({ action: 'confirm' })) { setDone('confirm'); setMode(null); }
  }, [post, sending]);

  const sendNote = useCallback(async () => {
    if (sending || !note.trim()) return;
    if (await post({ action: 'note', note })) setNoteSent(true);
  }, [post, sending, note]);

  const submit = useCallback(async () => {
    if (!mode || sending) return;
    if (mode === 'cancel' && !reason) return setError(t.needReason);
    if (mode === 'postpone' && !date) return setError(t.needDate);
    const ok = await post({
      action: mode,
      note,
      reason: mode === 'cancel' ? reason : undefined,
      date: mode === 'postpone' ? date : undefined,
    });
    if (ok) { setDone(mode); setMode(null); }
  }, [mode, reason, date, note, post, sending, t]);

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
    // أرقام ملتصقة: المسافة داخل الرقم تقلبه في النص العربي (6 599 ← 599 6)
    money: (n: number) => `${Math.round(n)} ${t.currency}`,
    mode, open, close,
    note, setNote,
    reason, setReason,
    date, setDate, dateMin: isoDay(1), dateMax: isoDay(30),
    submit, sending, error,
    confirmNow, sendNote, noteSent, canNote: !!data?.canNote && !noteSent,
    doneText, statusText,
    telHref: phone ? `tel:${phone}` : null,
    whatsappHref: waIntl.length >= 8 ? `https://wa.me/${waIntl}` : null,
  };
}
