// معاينة نسخة «ثيم بالكود» قبل نشرها: ?__code_preview=<vid> ← كوكي لهذا الدومين فقط (ساعتان)، ?__code_preview=off ← خروج.
// النسخة تُقرأ من مجلد هذا المتجر فقط (stores/{storeId}/code/{vid}) — معرّف نسخة متجر آخر لا يعرض شيئاً.
// بلا اعتماد على Next هنا: يُستعمل في middleware والصفحة معاً.
export const PREVIEW_PARAM = '__code_preview';
export const PREVIEW_COOKIE = 'mds_cp';
export const PREVIEW_HEADER = 'x-mds-code-preview';
export const PREVIEW_MAX_AGE = 2 * 60 * 60;
export const VID = /^v[a-z0-9]{10}$/;

export const validVid = (v: unknown): v is string => typeof v === 'string' && VID.test(v);

/** رابط فيه ?__code_preview: ماذا نفعل بالكوكي (null = لا شيء) */
export function previewParam(value: string | null): { set: string } | { clear: true } | null {
  if (value === null) return null;
  if (value === 'off') return { clear: true };
  return validVid(value) ? { set: value } : null;
}

/** النسخة المعروضة: المعاينة إن وُجدت، وإلا المنشورة (إن كان المتجر على ثيم بالكود) */
export function pickCodeVid(store: { themeCopyKind?: string | null; themeCopyId?: string | null } | null | undefined, preview: string | null | undefined): { vid: string; preview: boolean } | null {
  if (!store) return null;
  if (validVid(preview)) return { vid: preview, preview: preview !== store.themeCopyId || store.themeCopyKind !== 'codetheme' };
  if (store.themeCopyKind === 'codetheme' && validVid(store.themeCopyId)) return { vid: store.themeCopyId, preview: false };
  return null;
}
