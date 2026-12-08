'use client'

import { useEffect, useState } from 'react'

// ثيم تصميم (صنعه الأدمن عبر MCP): ملف تصميمه يُعرض في المعاينة بدل القالب الافتراضي للمحرّك.
// ثيم عادي = 404 ← undefined (المعاينة كما كانت). اللغة = لغة المعاينة.
export function useThemeDesign(theme: string, lang: string) {
  const [site, setSite] = useState<Record<string, unknown> | null | undefined>(undefined)
  useEffect(() => {
    let off = false
    fetch(`/api/themes/design/${encodeURIComponent(theme)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (!off) setSite(j && typeof j === 'object' ? j : null) })
      .catch(() => { if (!off) setSite(null) })
    return () => { off = true }
  }, [theme])
  return { ready: site !== undefined, site: site ? { ...site, lang } : undefined }
}
