"use client";

import { animate, motion, MotionConfig, useInView, type HTMLMotionProps } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Respeta prefers-reduced-motion en todas las animaciones de motion. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Aparece al entrar en pantalla (fade + subida + desenfoque). */
export function Reveal({
  delay = 0,
  y = 28,
  children,
  ...rest
}: { delay?: number; y?: number; children: ReactNode } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Título que sube palabra por palabra desde una máscara. */
export function SplitWords({
  text,
  className,
  as: Tag = "h2",
  delay = 0,
  onMount = false,
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "span";
  delay?: number;
  /** true = anima al montar (hero) en vez de al entrar en pantalla */
  onMount?: boolean;
}) {
  const words = text.split(" ");
  const trigger = onMount ? { animate: "show" } : { whileInView: "show", viewport: { once: true, margin: "-10% 0px" } };
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden
        initial="hidden"
        {...trigger}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: delay } } }}
      >
        {words.map((w, i) => (
          <span key={i}>
            <span className="split-mask">
              <motion.span
                className="split-word"
                variants={{
                  hidden: { y: "110%", rotate: 4 },
                  show: { y: "0%", rotate: 0, transition: { duration: 0.9, ease: EASE } },
                }}
              >
                {w}
              </motion.span>
            </span>
            {i < words.length - 1 && " "}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}

/** Número que cuenta hacia arriba al verse y cuando cambia el valor. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const from = useRef(0);

  useEffect(() => {
    if (!inView || !ref.current) return;
    const el = ref.current;
    const controls = animate(from.current, value, {
      duration: from.current === 0 ? 1.6 : 0.8,
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = String(Math.round(v));
      },
    });
    from.current = value;
    return () => controls.stop();
  }, [inView, value]);

  return <span ref={ref}>{value}</span>;
}

/**
 * Un solo listener global para el efecto "spotlight" y la inclinación 3D de
 * las tarjetas con data-fx. Evita un hook por tarjeta.
 */
export function PointerFX() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current: HTMLElement | null = null;

    const reset = (el: HTMLElement) => {
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
      el.classList.remove("is-pointer");
    };

    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>("[data-fx]") ?? null;
      if (current && current !== el) reset(current);
      current = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      if (!reduce && el.dataset.fx === "tilt") {
        el.style.setProperty("--rx", `${((0.5 - y) * 7).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
      }
      el.classList.add("is-pointer");
    };
    const onLeave = () => {
      if (current) reset(current);
      current = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onLeave, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onLeave);
    };
  }, []);
  return null;
}
