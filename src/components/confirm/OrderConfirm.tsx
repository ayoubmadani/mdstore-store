'use client';

// صفحة تأكيد الطلب المشتركة — تظهر في ثيم لا يصدّر Confirm. المنطق كله في useOrderConfirm.
// CSS خاص بالصفحة (بلا Tailwind): ثيمات المتاجر فيها reset عام (* { margin:0; padding:0 })
// يغلب أدوات Tailwind (هي داخل @layer) — هنا قواعد عادية بمحدِّد .mdc أقوى من *

import { useOrderConfirm } from './useOrderConfirm';

type StoreLike = { language?: string | null; design?: { primaryColor?: string | null } | null } | null;

export default function OrderConfirm({ token, store }: { token: string; store: StoreLike }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const dir = t.dir;
  const primary = store?.design?.primaryColor || '#059669';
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
.mdc .mdc-line{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:#4b5563}
.mdc .mdc-line b{color:#111827}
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

  if (c.fatal) {
    return (
      <main dir={dir} className="mdc"><style>{css}</style>
        <div className="mdc-wrap"><p className="mdc-banner mdc-info" style={{ textAlign: 'center' }}>{c.fatal}</p></div>
      </main>
    );
  }
  if (!c.data) {
    return <main className="mdc"><style>{css}</style><div className="mdc-spin" /></main>;
  }

  const data = c.data;
  const { order } = data;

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
                <span>{it.name} <span className="mdc-qty" dir="ltr">× {it.quantity}</span></span>
                {it.price != null && <b style={{ flexShrink: 0 }}>{c.money(it.price)}</b>}
              </li>
            ))}
          </ul>
          <div className="mdc-line"><span>{t.count}</span><b>{order.count}</b></div>
          <div className="mdc-line"><span>{t.subtotal}</span><b>{c.money(order.subtotal)}</b></div>
          {!order.isDigital && (
            <div className="mdc-line"><span>{t.shipping}</span><b>{order.shipping > 0 ? c.money(order.shipping) : t.freeShipping}</b></div>
          )}
          <div className="mdc-total">
            <span>{t.total}</span>
            <span>{c.money(order.total)}</span>
          </div>
        </section>

        {c.doneText && <p className="mdc-banner mdc-ok">{c.doneText}</p>}
        {c.statusText && <p className="mdc-banner mdc-info">{c.statusText}</p>}

        {/* القرار */}
        {data.canAct && !c.mode && (
          <>
            <button className="mdc-btn mdc-confirm" style={{ backgroundColor: primary }} onClick={() => c.open('confirm')}>
              ✅ {t.confirm}
            </button>
            <div className="mdc-row">
              <button className="mdc-btn mdc-postpone" onClick={() => c.open('postpone')}>📅 {t.postpone}</button>
              <button className="mdc-btn mdc-cancel" onClick={() => c.open('cancel')}>✕ {t.cancel}</button>
            </div>
            {data.lastAction && <p className="mdc-hint">{t.change}</p>}
          </>
        )}

        {data.canAct && c.mode && (
          <section className="mdc-card">
            <p className="mdc-title">
              {c.mode === 'confirm' ? `✅ ${t.confirm}` : c.mode === 'postpone' ? `📅 ${t.postpone}` : `✕ ${t.cancel}`}
            </p>

            {c.mode === 'cancel' && (
              <div className="mdc-label">
                {t.reason}
                {data.cancelReasons.map((r) => (
                  <label key={r} className={`mdc-reason${c.reason === r ? ' on' : ''}`}>
                    <input type="radio" name="reason" value={r} checked={c.reason === r} onChange={() => c.setReason(r)} />
                    {t.reasons[r] ?? r}
                  </label>
                ))}
              </div>
            )}

            {c.mode === 'postpone' && (
              <label className="mdc-label">
                {t.date}
                <input type="date" className="mdc-input" value={c.date} min={c.dateMin} max={c.dateMax} onChange={(e) => c.setDate(e.target.value)} />
              </label>
            )}

            <label className="mdc-label">
              {t.note}
              <textarea className="mdc-input" value={c.note} onChange={(e) => c.setNote(e.target.value)} maxLength={300} rows={2} placeholder={t.notePh} />
            </label>

            {c.error && <p className="mdc-error">{c.error}</p>}

            <div className="mdc-flex">
              <button
                className="mdc-btn"
                onClick={c.submit}
                disabled={c.sending}
                style={{ color: '#fff', backgroundColor: c.mode === 'cancel' ? '#dc2626' : c.mode === 'postpone' ? '#d97706' : primary }}
              >
                {c.sending ? '…' : t.send}
              </button>
              <button className="mdc-btn mdc-back" onClick={c.close}>{t.back}</button>
            </div>
          </section>
        )}

        {/* الاستفسار */}
        {(c.telHref || c.whatsappHref) && (
          <section className="mdc-card">
            <p className="mdc-title" style={{ fontSize: 14 }}>{t.contact}</p>
            <div className="mdc-flex">
              {c.telHref && (
                <a className="mdc-btn mdc-dark" href={c.telHref}>📞 {t.call} <span dir="ltr">{data.store.phone}</span></a>
              )}
              {c.whatsappHref && (
                <a className="mdc-btn mdc-wa" href={c.whatsappHref} target="_blank" rel="noreferrer">{t.whatsapp}</a>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
