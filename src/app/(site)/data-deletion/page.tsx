import type { Metadata } from 'next';
import { siteAlternates } from '@/lib/site-og';
import LegalDoc, { legalText, legalTitle } from '@/components/legal/LegalDoc';

// نص قانوني ثابت (ميتا تفتح هذا الرابط عند مراجعة التطبيق) — المحتوى في components/legal/content.ts
export async function generateMetadata(): Promise<Metadata> {
  const { text } = await legalText('deletion');
  return { title: legalTitle(text), robots: { index: true, follow: true }, alternates: await siteAlternates('/data-deletion') };
}

export default function DataDeletionPage() {
  return <LegalDoc doc="deletion" />;
}
