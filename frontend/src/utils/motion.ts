import { useEffect, useRef, useState } from "react";

export function useClock(): { time: string; date: string } {
  const [now, setNow] = useState<{ time: string; date: string }>({
    time: "9:41am",
    date: "25 December, 2026",
  });

  useEffect(() => {
    function format() {
      const d = new Date();
      const hrs = d.getHours();
      const h12 = hrs % 12 || 12;
      const mins = String(d.getMinutes()).padStart(2, "0");
      const mer = hrs >= 12 ? "pm" : "am";
      const month = d.toLocaleString("en-US", { month: "long" });
      const time = `${h12}:${mins}${mer}`;
      const date = `${d.getDate()} ${month}, ${d.getFullYear()}`;
      setNow((prev) => (prev.time === time && prev.date === date ? prev : { time, date }));
    }
    format();
    const id = window.setInterval(format, 15000);
    return () => window.clearInterval(id);
  }, []);

  return now;
}

export function useInViewOnce(threshold = 0) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;

    function checkVisible() {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (r.top < vh - 16 && r.bottom > 0) {
        setSeen(true);
        return true;
      }
      return false;
    }

    if (checkVisible()) return;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) || checkVisible()) {
          setSeen(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -16px 0px" },
    );
    obs.observe(el);

    const onScrollOrResize = () => {
      if (checkVisible()) obs.disconnect();
    };
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);

    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [seen, threshold]);

  return { ref, seen };
}

export function useCountUpOnScroll(target: number) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;

    function update() {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 60;
      if (atBottom) {
        setValue(target);
        return;
      }
      const start = vh; // element top hits viewport bottom
      const end = vh * 0.58; // reaches full count comfortably before mid viewport
      const raw = (start - rect.top) / Math.max(start - end, 1);
      const progress = Math.max(0, Math.min(1, raw));
      setValue(Math.round(progress * target));
    }

    function onScroll() {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        update();
      });
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [target]);

  return { ref, value };
}

export function useMagnetic<T extends HTMLElement>(strength = 7) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) return;

    let cachedRect: DOMRect | null = null;
    let raf = 0;
    let tx = 0;
    let ty = 0;

    function onEnter() {
      if (el) cachedRect = el.getBoundingClientRect();
    }

    function apply() {
      raf = 0;
      if (el) el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }

    function onMove(e: MouseEvent) {
      if (!el) return;
      const r = cachedRect ?? el.getBoundingClientRect();
      cachedRect = r;
      tx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * strength;
      ty = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * strength;
      if (!raf) raf = window.requestAnimationFrame(apply);
    }

    function onLeave() {
      cachedRect = null;
      tx = 0;
      ty = 0;
      if (!raf) raf = window.requestAnimationFrame(apply);
    }

    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mousemove", onMove, { passive: true });
    el.addEventListener("mouseleave", onLeave);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [strength]);

  return ref;
}

export function triggerPulse(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("pulse-confirm");
  // force reflow to restart animation reliably
  void el.offsetWidth;
  el.classList.add("pulse-confirm");
}
