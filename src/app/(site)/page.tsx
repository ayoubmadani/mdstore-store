import type { Metadata } from 'next';
import { siteOpenGraph, siteAlternates } from '@/lib/site-og';
import { localePath } from '@/lib/site-locale';
import Link from 'next/link';
import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import { ArrowLeft, ArrowRightLeft, ShieldCheckIcon, BarChart3, Truck, Code2, Headphones, MessageSquareText, Rocket } from 'lucide-react';
import HeroShowcase, { type HeroMock } from '@/components/site/HeroShowcase';
import HeroTilt from '@/components/site/HeroTilt';

import homeBgPattern from '@/assets/site/home-bg-pattern.webp';

const DASHBOARD_URL = process.env.NEXT_PUBLIC_DASHBOARD_URL || '';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('home');
  // The (site) route group's own index page doesn't inherit the group
  // layout's title.template (unlike nested pages), so the "| MdStore"
  // suffix is applied explicitly here instead of relying on the template.
  const title = `${t('meta_title')} | MdStore`;
  return {
    title,
    description: t('meta_description'),
    alternates: await siteAlternates('/'),
    openGraph: {
      ...(await siteOpenGraph('/')),
      title,
      description: t('meta_description'),
    },
  };
}

export default async function HomePage() {
  const t = await getTranslations('home');
  const locale = await getLocale();

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 transition-colors duration-300">
      <section className="relative overflow-hidden pt-16 pb-28 lg:pt-24 lg:pb-36">
        {/* خلفية: شبكة خفيفة تتلاشى + توهّج بنفسجي */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(99,102,241,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(99,102,241,0.08)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,#000_40%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-40 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-[900px] h-[600px] rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 blur-[140px]" />
        <div className="pointer-events-none absolute bottom-0 end-0 w-[500px] h-[400px] rounded-full bg-purple-500/10 blur-[120px]" />

        <div className="container mx-auto px-6 relative z-10">
          <HeroTilt className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] items-center gap-16 lg:gap-12">
            <div className="min-w-0 text-center lg:text-start">
              <span className="inline-flex items-center gap-2 py-1.5 ps-1.5 pe-4 rounded-full border border-indigo-200/70 dark:border-indigo-500/20 bg-white/70 dark:bg-indigo-500/10 backdrop-blur text-indigo-700 dark:text-indigo-300 text-sm font-bold mb-7">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center"><Rocket size={13} /></span>
                {t('new_feature')}
              </span>
              <h1 className="text-[2.75rem] sm:text-6xl lg:text-7xl font-black tracking-tight text-gray-900 dark:text-white leading-[1.08] mb-6">
                {t('hero_title')}{' '}
                <span className="block bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 bg-clip-text text-transparent pb-2">
                  {t('hero_sub')}
                </span>
              </h1>
              <p className="text-gray-500 dark:text-gray-400 text-lg lg:text-xl leading-relaxed mb-9 max-w-lg mx-auto lg:mx-0">
                {t('hero_desc')}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link
                  href={`${DASHBOARD_URL}/select-lang/${locale}`}
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 shadow-xl shadow-indigo-500/25 transition-all hover:-translate-y-0.5"
                >
                  {t('get_started')}
                  <ArrowLeft size={18} className="ltr:rotate-180 transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                </Link>
                <Link
                  href={localePath(locale, '/about')}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 bg-white/80 dark:bg-white/5 backdrop-blur text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 rounded-2xl font-bold text-lg hover:bg-gray-50 dark:hover:bg-white/10 transition-all"
                >
                  {t('learn_more')}
                </Link>
              </div>

              <ul className="mt-9 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3 text-sm font-semibold text-gray-500 dark:text-gray-400">
                <li className="inline-flex items-center gap-2"><Truck size={16} className="text-indigo-500" />{t('hero_point_delivery')}</li>
                <li className="inline-flex items-center gap-2"><MessageSquareText size={16} className="text-indigo-500" />{t('hero_point_sms')}</li>
                <li className="inline-flex items-center gap-2"><BarChart3 size={16} className="text-indigo-500" />{t('hero_point_ads')}</li>
              </ul>
            </div>

            <div className="relative min-w-0 px-3 sm:px-10 lg:px-0">
              <HeroShowcase m={t.raw('hero_mock') as HeroMock} />
            </div>
          </HeroTilt>
        </div>
      </section>

      <section className="relative py-24 bg-[#f8fafc] dark:bg-zinc-900/50 transition-colors duration-300 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <Image
            src={homeBgPattern}
            alt=""
            fill
            className="object-cover opacity-[0.04] dark:opacity-[0.07]"
          />
        </div>

        <div className="container mx-auto px-6 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
              {t('features_title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard
              icon={<ArrowRightLeft className="text-indigo-600 dark:text-indigo-400" />}
              title={t('feat1_title')}
              desc={t('feat1_desc')}
            />
            <FeatureCard
              icon={<ShieldCheckIcon className="text-emerald-600 dark:text-emerald-400" />}
              title={t('feat2_title')}
              desc={t('feat2_desc')}
            />
            <FeatureCard
              icon={<BarChart3 className="text-purple-600 dark:text-purple-400" />}
              title={t('feat3_title')}
              desc={t('feat3_desc')}
            />
            <FeatureCard
              icon={<Truck className="text-blue-600 dark:text-blue-400" />}
              title={t('feat4_title')}
              desc={t('feat4_desc')}
            />
            <FeatureCard
              icon={<Code2 className="text-pink-600 dark:text-pink-400" />}
              title={t('feat5_title')}
              desc={t('feat5_desc')}
            />
            <FeatureCard
              icon={<Headphones className="text-orange-600 dark:text-orange-400" />}
              title={t('feat6_title')}
              desc={t('feat6_desc')}
            />
          </div>

          <div className="text-center mt-14">
            <Link
              href={localePath(locale, '/features')}
              className="inline-block px-10 py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 shadow-xl shadow-indigo-200 dark:shadow-none transition-all"
            >
              {t('all_features')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

const FeatureCard = ({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) => (
  <div className="bg-white dark:bg-zinc-900 p-10 rounded-[2.5rem] border border-gray-50 dark:border-zinc-800 hover:border-indigo-100 dark:hover:border-indigo-900/30 hover:shadow-2xl hover:shadow-indigo-50 dark:hover:shadow-none transition-all group">
    <div className="w-14 h-14 bg-gray-50 dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
      {icon}
    </div>
    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">{title}</h3>
    <p className="text-gray-500 dark:text-gray-400 leading-relaxed">{desc}</p>
  </div>
);
