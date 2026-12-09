import { NextRequest, NextResponse } from 'next/server'
import { loadCodeAssets, validIds } from '@/code-theme/server/assets'

export const runtime = 'nodejs'

// كود نسخة الثيم بالكود للمتصفح — ملفوف في __mdsDefine (يُحمَّل بوسم <script> بلا eval). النسخة مقفلة ← كاش طويل
export async function GET(_req: NextRequest, { params }: { params: Promise<{ storeId: string; vid: string }> }) {
  const { storeId, vid } = await params
  if (!validIds(storeId, vid)) return NextResponse.json({ error: 'invalid' }, { status: 400 })
  const a = await loadCodeAssets(storeId, vid)
  if (!a) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const body = `window.__mdsDefine&&window.__mdsDefine(${JSON.stringify(vid)},function(require,module,exports){\n${a.js}\n});`
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
