// store/useCartStore.ts
import { create } from 'zustand';

interface CartState {
  count: number;
  // دالة لزيادة العدد وتحديث localStorage في نفس الوقت (اختياري)
  inc: () => void;
  // دالة لضبط القيمة الأولية عند تحميل الصفحة
  initCount: (countItemsCart: number) => void;
}

export const useCartStore = create<CartState>((set) => ({
  count: 0,

  inc: () => {
    // كل الثيمات تستدعي inc عند «أضف إلى السلة» ← حدث add_to_cart لبيكسل Google (مسار الشراء في تقارير GA)
    try {
      const g = typeof window !== 'undefined' ? (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag : undefined;
      g?.('event', 'add_to_cart', { currency: 'DZD' });
    } catch { /* بلا تتبّع */ }
    set((state) => ({ count: state.count + 1 }));
  },

  initCount: (countItemsCart) => set(() => ({ 
    count: countItemsCart 
  })),
}));
