'use client';
// عمق ثلاثي الأبعاد للـ hero بلا مكتبة: يكتب --mx و --my (من -1 إلى 1) حسب مكان الفأرة،
// و HeroShowcase يميل ويحرّك طبقاته بها (CSS فقط). حاسوب فقط، ويتوقف مع «تقليل الحركة».
import { useEffect, useRef, type ReactNode } from 'react';

export default function HeroTilt({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ok = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      el.style.setProperty('--mx', x.toFixed(3));
      el.style.setProperty('--my', y.toFixed(3));
    };
    const move = (e: PointerEvent) => {
      if (!ok.matches || calm.matches) return;
      const r = el.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const leave = () => { x = 0; y = 0; if (!frame) frame = requestAnimationFrame(apply); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}
