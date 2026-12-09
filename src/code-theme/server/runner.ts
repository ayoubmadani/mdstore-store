// طلب العرض من theme-runner (خدمة معزولة داخلية). يرسل الكود فقط إن لم يكن محمّلاً عنده (409).

const RUNNER = process.env.THEME_RUNNER_URL || 'http://theme-runner:7400';

export type Rendered = { html: string; meta: { title?: string; description?: string; image?: string } | null };

async function post(body: unknown): Promise<Response> {
  return fetch(`${RUNNER}/render`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000), cache: 'no-store' });
}

export async function renderOnRunner(a: { hash: string; js: string; page: string; props: unknown; base: string }): Promise<Rendered> {
  const { js, ...rest } = a;
  let res = await post(rest);
  if (res.status === 409) res = await post(a);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`theme-runner ${res.status}: ${data?.error ?? ''}`);
  return { html: String(data.html ?? ''), meta: data.meta ?? null };
}
