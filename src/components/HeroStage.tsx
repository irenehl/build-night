"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { usePreloadedQuery, type Preloaded } from "convex/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { api } from "../../convex/_generated/api";
import { site } from "@/config/site";
import { ArrowDown, ArrowRight, MicIcon } from "./icons";
import { OrbGL } from "./fx/OrbGL";
import { CountUp, EASE, SplitWords } from "./fx/motion";
import { useMicLevel } from "./fx/useMicLevel";

// Todos los productos de ElevenLabs (misma lista que el formulario de envío)
const WORDS = site.products.filter((p) => p !== "Otro").map((p) => `${p}.`);

function RotatingWord() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2200);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <span className="rotator" aria-live="off">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={WORDS[i]}
          className="rotator-word"
          initial={{ y: "70%", opacity: 0, filter: "blur(10px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-70%", opacity: 0, filter: "blur(10px)" }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          {WORDS[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function MicButton({ mic }: { mic: ReturnType<typeof useMicLevel> }) {
  const on = mic.state === "on";
  const label =
    mic.state === "on"
      ? "Escuchando · toca para parar"
      : mic.state === "starting"
        ? "Pidiendo permiso…"
        : mic.state === "denied"
          ? "Sin acceso al micrófono"
          : mic.state === "unsupported"
            ? "Tu navegador no lo soporta"
            : "Háblale al orb";
  return (
    <div className="mic">
      <button
        type="button"
        className="mic-btn"
        data-on={on}
        onClick={() => (on ? mic.stop() : mic.start())}
        disabled={mic.state === "starting" || mic.state === "unsupported"}
        aria-pressed={on}
      >
        <span className="mic-icon">
          <MicIcon />
        </span>
        {label}
        {on && (
          <span className="mic-bars" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
      <span className="mic-hint">{on ? "Tu voz no sale de tu navegador." : "Pasa el cursor por el orb para oírlo hablar."}</span>
    </div>
  );
}

export function HeroStage({
  preloaded,
  newsCount,
  videoCount,
  ticker,
}: {
  preloaded: Preloaded<typeof api.projects.listPublished>;
  newsCount: number;
  videoCount: number;
  ticker: ReactNode;
}) {
  const projects = usePreloadedQuery(preloaded);
  const mic = useMicLevel();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const orbY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const orbScale = useTransform(scrollYProgress, [0, 1], [1, 0.8]);
  const copyY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const fade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  const stats = [
    { n: projects.length, one: "proyecto", many: "proyectos" },
    { n: newsCount, one: "novedad", many: "novedades" },
    { n: videoCount, one: "tutorial", many: "tutoriales" },
  ];

  return (
    <section ref={ref} className="hero">

      <div className="container hero-grid">
        <motion.div className="hero-copy" style={{ y: copyY, opacity: fade }}>

          <h1 className="display">
            <SplitWords as="span" className="display-line" text="Lo nuevo de ElevenLabs." onMount />
            <motion.span
              className="display-sub"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EASE, delay: 0.55 }}
            >
              Y lo que construyes con
            </motion.span>
            <motion.span
              style={{ display: "block" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.75 }}
            >
              <RotatingWord />
            </motion.span>
          </h1>


          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 1 }}
          >
            <Link href="/submit" className="btn btn-primary btn-lg">
              Subir mi proyecto <ArrowRight />
            </Link>
            <Link href="#novedades" className="btn btn-secondary btn-lg">
              Explorar
            </Link>
          </motion.div>

          <motion.div
            className="hero-stats"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.15 }}
          >
            {stats.map((s) => (
              <div key={s.one}>
                <strong>
                  <CountUp value={s.n} />
                </strong>
                <span>{s.n === 1 ? s.one : s.many}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>

        <motion.div className="hero-visual" style={{ y: orbY, scale: orbScale }}>
          <motion.div
            className="hero-orb"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, ease: EASE, delay: 0.2 }}
          >
            <span className="orb-ring" aria-hidden />
            <span className="orb-ring orb-ring-2" aria-hidden />
            <OrbGL levelRef={mic.levelRef} />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 1.3 }}>
            <MicButton mic={mic} />
          </motion.div>
        </motion.div>
      </div>

      <motion.a href="#novedades" className="scroll-cue" style={{ opacity: fade }} aria-label="Bajar a novedades">
        <ArrowDown />
      </motion.a>

      {ticker}
    </section>
  );
}
