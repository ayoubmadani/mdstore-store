import type { Metadata } from 'next';
import EditClient from './EditClient';

interface ParamsType {
    params: Promise<{ theme: string }>;
}

export const metadata: Metadata = {
    title: 'معاينة المحرر',
    robots: { index: false, follow: false },
};

// معاينة محرر «صمّم متجرك» (mdstore-editor) داخل iframe: الثيم الحقيقي + بيانات وهمية + مسودة التاجر
export default async function Page({ params }: ParamsType) {
    const { theme } = await params;
    return (
        <main>
            <EditClient theme={theme} />
        </main>
    );
}
