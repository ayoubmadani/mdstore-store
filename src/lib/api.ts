import axios from 'axios';
import { Store } from '@/types/store';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export interface Plan {
  id: string;
  name: string;
  currency: string;
  monthlyPrice: number;
  yearlyPrice: number | null;
  /** المدد المتاحة (مفعّلة عامةً ولها سعر) — يحسبها الـ API */
  intervals?: { interval: 'month' | 'quarter' | 'semester' | 'year' | 'biennial'; months: number; price: number; savingPercent: number }[];
  features?: {
    storeNumber?: number;
    productNumber?: number;
    landingPageNumber?: number;
    commission?: number;
    isNtfy?: boolean;
    pixelFacebookNumber?: number;
    pixelTiktokNumber?: number;
  };
}

export async function getActivePlans(): Promise<Plan[] | null> {
  if (!API_URL) return null;
  try {
    const { data } = await axios.get(`${API_URL}/plans?active=true`, { timeout: 10000 });
    return data || [];
  } catch {
    return null;
  }
}

export interface ContactFormInput {
  username: string;
  email: string;
  subject: string;
  message: string;
}

export async function submitContact(input: ContactFormInput): Promise<boolean> {
  if (!API_URL) return false;
  try {
    const response = await axios.post(`${API_URL}/admin/contact`, input, { timeout: 10000 });
    return response.status === 200 || response.status === 201;
  } catch {
    return false;
  }
}

export async function getProduct(domain: string, productId: string): Promise<any | null> {
  if (!API_URL || !domain || !productId) return null
  try {
    const { data } = await axios.get(
      `${API_URL}/products/public/${encodeURIComponent(domain)}/${productId}`,
      { timeout: 10000 },
    )
    return data || null
  } catch {
    return null
  }
}

export async function getStoreByDomain(
  domain: string,
  categoryId?: string,
  search?: string,
  page?: string,
): Promise<Store | null> {
  
  if (!API_URL) {
    console.error('❌ API_URL is not defined');
    return null;
  }

  // التحقق من وجود القيمة فقط، ونترك للـ API قرار التحقق من صحة الدومين
  if (!domain) return null;

  try {
    // نصيحة: إذا كنت تستدعي هذا من Server Component، يفضل استخدام fetch 
    // للحصول على ميزات التخزين المؤقت (Caching) الخاصة بـ Next.js.
    // أما إذا كنت تفضل Axios:
    const response = await axios.get(`${API_URL}/stores/domain/${domain}`, {
      params: {
        categoryId,
        search,
        page,
      },
      // في Next.js 15/16، الـ Fetching الافتراضي هو dynamic
      timeout: 10000, // إضافة مهلة زمنية للطلب
    });

    const result = response.data;
    const store = result.data || result;

    if (!store) return null;

    // دمج الإعدادات مع معالجة الصور الافتراضية
    return {
      ...store,
      design: {
        // تأكد من أن الـ Default values لا تظهر إلا إذا كانت القيمة الأصلية null أو undefined
        ...store.design,
        logoUrl: store.design?.logoUrl || '/default-logo.png',
        // أيقونة المتجر: favicon المتجر ثم شعاره — لا أيقونة MD أبداً في المتاجر
        faviconUrl: store.design?.faviconUrl || store.design?.logoUrl || '/default-favicon.png',
      }
    };

  } catch (error) {
    if (axios.isAxiosError(error)) {
      // تجنب إظهار 404 كخطأ فادح لأنه طبيعي عند بحث المتصفحات عن ملفات غير موجودة
      if (error.response?.status === 404) {
        console.warn(`🏪 Store not found for domain: ${domain}`);
      } else {
        console.error(`⚠️ API Error: ${error.response?.status} - ${error.message}`);
      }
    } else {
      console.error('🚨 Unexpected Error:', error);
    }
    return null;
  }
}

// Fetches a published builder-page by its own id — used when a domain is
// dedicated to it (Store.domains[].scope === 'landing_page'), since that
// Domain row only carries the page's id, not its own `domain` column.
// اختبار A/B على دومينه الخاص: يختار صفحة للزائر (v = الصفحة التي رآها من قبل) — الرد بنفس شكل صفحة المحرر + splitTestId
export async function resolveSplitTest(id: string, v?: string, preview?: string) {
  if (!API_URL || !id) return null;
  try {
    const { data } = await axios.get(`${API_URL}/split-tests/resolve`, { params: { id, v, preview }, timeout: 10000 });
    return data || null;
  } catch {
    return null;
  }
}

export async function getBuilderPageById(id: string) {
  if (!API_URL || !id) return null;
  try {
    const { data } = await axios.get(`${API_URL}/builder-pages/public/${id}`, { timeout: 10000 });
    return data || null;
  } catch {
    return null;
  }
}