import { NextRequest, NextResponse } from 'next/server'
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3'

export const runtime = 'nodejs'

let s3: S3Client | null = null
function getS3() {
  if (!s3) {
    s3 = new S3Client({
      region:         process.env.AWS_REGION || 'auto',
      endpoint:       process.env.AWS_ENDPOINT,
      forcePathStyle: process.env.AWS_FORCE_PATH_STYLE === 'true',
      credentials: {
        accessKeyId:     process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    })
  }
  return s3
}

const fetchKey = (key: string) =>
  getS3().send(new GetObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET_NAME!,
    Key:    key,
  }))

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> },
) {
  const { slug } = await params
  const fullSlug = slug.join('/')
  // Last segment is the theme name — used as flat fallback (strips lang prefix)
  const flatSlug = slug[slug.length - 1]

  // نسخة ثيم المتجر: /api/themes/copy/{storeId}/{copyId} ← stores/{storeId}/copies/{copyId}/theme.js
  if (slug[0] === 'copy') {
    const [, storeId, copyId] = slug
    if (slug.length !== 3 || !/^[0-9a-f-]{36}$/i.test(storeId) || !/^c[a-z0-9]{10}$/.test(copyId)) {
      return NextResponse.json({ error: 'Invalid theme copy' }, { status: 400 })
    }
    try {
      const obj = await fetchKey(`stores/${storeId}/copies/${copyId}/theme.js`)
      const code = await (obj.Body as any).transformToString()
      // النسخة تتغيّر عند نشر تصميم أو «الرجوع» — كاش قصير مثل الثيمات
      return new NextResponse(code, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=60' } })
    } catch {
      return NextResponse.json({ error: `Theme copy not found: ${copyId}` }, { status: 404 })
    }
  }

  // ثيم تصميم (صنعه الأدمن عبر MCP): /api/themes/design/{slug} ← themes/designs/{slug}/site.json — لمعاينة المعرض
  if (slug[0] === 'design') {
    const name = slug[1]
    if (slug.length !== 2 || !/^[a-z0-9][a-z0-9-]{0,59}$/i.test(name)) return NextResponse.json({ error: 'Invalid theme' }, { status: 400 })
    try {
      const obj = await fetchKey(`themes/designs/${name}/site.json`)
      const json = await (obj.Body as any).transformToString()
      return new NextResponse(json, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600' } })
    } catch {
      return NextResponse.json(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } })
    }
  }

  // تطوير فقط: ثيم مبني محلياً (node scripts/bundle-themes.mjs --out=<dir>) بدل R2 — لتجربة ثيم قبل رفعه
  const localDir = process.env.NODE_ENV !== 'production' ? process.env.LOCAL_THEMES_DIR : undefined
  if (localDir) {
    try {
      const { readFile } = await import('node:fs/promises')
      const code = await readFile(`${localDir}/${flatSlug}.js`, 'utf8')
      return new NextResponse(code, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } })
    } catch { /* غير موجود محلياً ← R2 */ }
  }

  try {
    let obj
    try {
      // 1. Try exact path: themes/{lang}/{name}.js or themes/{name}.js
      obj = await fetchKey(`themes/${fullSlug}.js`)
    } catch {
      try {
        // 2. Flat fallback: themes/{name}.js (trilingual single-file themes)
        if (flatSlug !== fullSlug) {
          obj = await fetchKey(`themes/${flatSlug}.js`)
        } else {
          throw new Error('skip')
        }
      } catch {
        // 3. Default theme
        obj = await fetchKey('themes/default.js')
      }
    }

    const code = await (obj.Body as any).transformToString()

    return new NextResponse(code, {
      headers: {
        'Content-Type':  'text/javascript; charset=utf-8',
        // كاش CDN قصير: ثيم مرفوع من جديد (إصلاح) يصل للزوار خلال دقيقة أو اثنتين، لا بعد ساعات
        'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=60',
      },
    })
  } catch {
    return NextResponse.json(
      { error: `Theme not found: ${fullSlug}` },
      { status: 404 },
    )
  }
}
