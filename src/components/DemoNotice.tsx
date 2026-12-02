'use client';

// متجر تجريبي (أنشأه الأدمن لتاجر قبل موافقته): تنبيه من المنصة فوق الثيم.
// كل الصفحات: شريط ثابت أسفل الصفحة. صفحة النجاح بعد «الطلب»: بطاقة واضحة — الطلب محاكاة، لم يُرسل ولم يُحفظ شيء
// (الـ API يرجع نجاحاً ظاهرياً للمتجر التجريبي ولا يحفظ الطلب).
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Info } from 'lucide-react';

const T: Record<string, { strip: string; title: string; body: string; ok: string }> = {
  ar: {
    strip: 'نموذج تجريبي للمعاينة فقط — الطلبات لا تُرسل',
    title: 'هذا طلب تجريبي',
    body: 'هذا المتجر نموذج للعرض فقط: طلبك لم يُرسل إلى أي أحد، ولم تُحفظ أي بيانات كتبتها.',
    ok: 'متابعة التصفح',
  },
  fr: {
    strip: 'Démo pour aperçu uniquement — les commandes ne sont pas envoyées',
    title: 'Commande de démonstration',
    body: "Cette boutique est une démo : votre commande n'a été envoyée à personne et aucune donnée saisie n'a été enregistrée.",
    ok: 'Continuer',
  },
  en: {
    strip: 'Preview demo only — orders are not sent',
    title: 'This is a demo order',
    body: 'This store is a demo: your order was not sent to anyone and none of the data you entered was saved.',
    ok: 'Keep browsing',
  },
};

export default function DemoNotice({ language }: { language: string }) {
  const t = T[language] || T.ar;
  const path = usePathname() || '';
  const onSuccess = /\/success(fully)?\/?$/.test(path);
  const [closed, setClosed] = useState<string | null>(null);
  const showCard = onSuccess && closed !== path;
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  return (
    <>
      {showCard && (
        <div dir={dir} role="dialog" aria-modal="true" aria-labelledby="mds-demo-title"
          style={{ position: 'fixed', inset: 0, zIndex: 2147483001, background: 'rgba(17,24,39,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ width: '100%', maxWidth: 420, background: '#fff', color: '#111827', borderRadius: 16, padding: '24px 22px', boxShadow: '0 20px 50px rgba(0,0,0,.3)', textAlign: 'center', font: '400 15px/1.7 system-ui, sans-serif' }}>
            <span style={{ display: 'inline-flex', width: 52, height: 52, borderRadius: '50%', alignItems: 'center', justifyContent: 'center', background: '#FEF3C7', color: '#B45309', marginBottom: 10 }}>
              <Info size={26} aria-hidden="true" />
            </span>
            <h2 id="mds-demo-title" style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 800 }}>{t.title}</h2>
            <p style={{ margin: '0 0 18px', color: '#374151' }}>{t.body}</p>
            <button type="button" onClick={() => setClosed(path)} autoFocus
              style={{ width: '100%', padding: '12px 16px', border: 0, borderRadius: 12, background: '#111827', color: '#fff', font: '700 15px system-ui, sans-serif', cursor: 'pointer' }}>
              {t.ok}
            </button>
          </div>
        </div>
      )}
      <div dir={dir} role="note" style={{ position: 'fixed', insetInline: 0, bottom: 0, zIndex: 2147483000, background: '#111827', color: '#fff', textAlign: 'center', padding: '10px 14px', font: '700 14px/1.4 system-ui, sans-serif' }}>
        {t.strip}
      </div>
    </>
  );
}
