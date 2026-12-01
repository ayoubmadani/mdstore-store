// نصوص صفحة تأكيد الطلب (ar/fr/en) — ملف عادي (بلا 'use client') ليُستعمل في الخادم (عنوان الصفحة) والعميل

export const STRINGS = {
  ar: {
    dir: 'rtl' as const,
    title: 'تأكيد الطلب', hello: 'مرحباً {name}', summary: 'ملخص طلبك', total: 'الإجمالي', currency: 'دج',
    count: 'عدد المنتجات', subtotal: 'مجموع المنتجات', shipping: 'تكلفة التوصيل', freeShipping: 'مجاني',
    confirm: 'تأكيد الطلب', postpone: 'تأجيل الطلب', cancel: 'إلغاء الطلب',
    note: 'ملاحظة (اختياري)', notePh: 'مثال: اتصلوا بعد الساعة 5 مساءً',
    date: 'تاريخ الاستلام المناسب', reason: 'سبب الإلغاء', send: 'إرسال', back: 'رجوع',
    reasons: { changed_mind: 'غيّرت رأيي', price: 'السعر مرتفع', delay: 'مدة التوصيل طويلة', duplicate: 'طلبت مرتين بالخطأ', other: 'سبب آخر' } as Record<string, string>,
    done: {
      confirm: 'شكراً! تم تأكيد طلبك وسيتم تجهيزه للشحن.',
      postpone: 'تم تأجيل طلبك إلى {date}.',
      cancel: 'تم إلغاء طلبك. نتمنى خدمتك في مرة قادمة.',
    },
    status: {
      confirmed: 'طلبك مؤكد.', shipping: 'طلبك في الطريق إليك.', delivered: 'تم تسليم طلبك.',
      cancelled: 'هذا الطلب ملغى.', returned: 'هذا الطلب مُرجَع.',
    } as Record<string, string>,
    change: 'يمكنك تغيير اختيارك ما دام الطلب لم يُعالَج.',
    contact: 'للاستفسار تواصل مع المتجر', call: 'اتصال', whatsapp: 'واتساب',
    expired: 'انتهت صلاحية هذا الرابط. تواصل مع المتجر مباشرة.', notFound: 'الرابط غير صحيح.', error: 'حدث خطأ، حاول مرة أخرى.',
    noteAsk: 'هل تريد إضافة ملاحظة؟ (اختياري)', noteSend: 'إرسال الملاحظة', noteSent: 'وصلت ملاحظتك إلى المتجر، شكراً.',
    needReason: 'اختر سبب الإلغاء', needDate: 'اختر تاريخاً بين الغد و30 يوماً',
  },
  fr: {
    dir: 'ltr' as const,
    title: 'Confirmation de commande', hello: 'Bonjour {name}', summary: 'Récapitulatif de votre commande', total: 'Total', currency: 'DA',
    count: 'Nombre de produits', subtotal: 'Sous-total produits', shipping: 'Frais de livraison', freeShipping: 'Gratuite',
    confirm: 'Confirmer la commande', postpone: 'Reporter', cancel: 'Annuler la commande',
    note: 'Remarque (facultatif)', notePh: 'Ex : appelez après 17h',
    date: 'Date de réception souhaitée', reason: "Motif d'annulation", send: 'Envoyer', back: 'Retour',
    reasons: { changed_mind: "J'ai changé d'avis", price: 'Prix trop élevé', delay: 'Délai de livraison trop long', duplicate: 'Commande en double', other: 'Autre motif' } as Record<string, string>,
    done: {
      confirm: 'Merci ! Votre commande est confirmée et sera préparée.',
      postpone: 'Votre commande est reportée au {date}.',
      cancel: 'Votre commande est annulée.',
    },
    status: {
      confirmed: 'Votre commande est confirmée.', shipping: 'Votre commande est en route.', delivered: 'Commande livrée.',
      cancelled: 'Cette commande est annulée.', returned: 'Cette commande est retournée.',
    } as Record<string, string>,
    change: 'Vous pouvez changer votre choix tant que la commande n’est pas traitée.',
    contact: 'Une question ? Contactez la boutique', call: 'Appeler', whatsapp: 'WhatsApp',
    expired: 'Ce lien a expiré. Contactez la boutique.', notFound: 'Lien invalide.', error: 'Une erreur est survenue, réessayez.',
    noteAsk: 'Souhaitez-vous ajouter une remarque ? (facultatif)', noteSend: 'Envoyer la remarque', noteSent: 'Votre remarque a été transmise à la boutique. Merci.',
    needReason: 'Choisissez un motif', needDate: 'Choisissez une date entre demain et 30 jours',
  },
  en: {
    dir: 'ltr' as const,
    title: 'Order confirmation', hello: 'Hello {name}', summary: 'Your order', total: 'Total', currency: 'DZD',
    count: 'Items', subtotal: 'Products subtotal', shipping: 'Delivery', freeShipping: 'Free',
    confirm: 'Confirm order', postpone: 'Postpone', cancel: 'Cancel order',
    note: 'Note (optional)', notePh: 'e.g. call after 5 pm',
    date: 'Preferred delivery date', reason: 'Reason for cancelling', send: 'Send', back: 'Back',
    reasons: { changed_mind: 'I changed my mind', price: 'Price too high', delay: 'Delivery takes too long', duplicate: 'Ordered twice by mistake', other: 'Other reason' } as Record<string, string>,
    done: {
      confirm: 'Thank you! Your order is confirmed.',
      postpone: 'Your order is postponed to {date}.',
      cancel: 'Your order is cancelled.',
    },
    status: {
      confirmed: 'Your order is confirmed.', shipping: 'Your order is on its way.', delivered: 'Order delivered.',
      cancelled: 'This order is cancelled.', returned: 'This order was returned.',
    } as Record<string, string>,
    change: 'You can change your choice until the order is processed.',
    contact: 'Questions? Contact the store', call: 'Call', whatsapp: 'WhatsApp',
    expired: 'This link has expired. Please contact the store.', notFound: 'Invalid link.', error: 'Something went wrong, try again.',
    noteAsk: 'Would you like to add a note? (optional)', noteSend: 'Send note', noteSent: 'Your note was sent to the store. Thank you.',
    needReason: 'Choose a reason', needDate: 'Pick a date between tomorrow and 30 days',
  },
};

export type ConfirmStrings = (typeof STRINGS)[keyof typeof STRINGS];

/** نصوص صفحة التأكيد حسب لغة المتجر (ar افتراضياً) */
export function confirmStrings(language?: string | null): ConfirmStrings {
  return STRINGS[(language as keyof typeof STRINGS)] ?? STRINGS.ar;
}
