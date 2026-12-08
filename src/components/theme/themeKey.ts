// أي ثيم يُحمَّل للمتجر: نسخته (stores/{id}/copies/{copyId}/theme.js) إن وُجدت، وإلا الثيم الأصلي.
// المسار يُستعمل في /api/themes/{key} ← ThemeRunner، وهو أيضاً مفتاح الثيم في StoreProvider.
export function themeKey(store: any): string {
  if (store?.id && store?.themeCopyId && store?.themeCopyKind) return `copy/${store.id}/${store.themeCopyId}`
  return store?.theme?.slug || 'default'
}
