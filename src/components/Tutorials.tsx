"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { NewsItem } from "@/lib/types";
import { shortDate } from "@/lib/text";
import { EASE } from "./fx/motion";
import { NewsCard } from "./NewsFeed";
import { ChevronLeft, ChevronRight, PlayIcon } from "./icons";
import { VideoModal, type ModalVideo } from "./VideoModal";

const FEATURED = 5;
const ROTATE_MS = 7000;

const hires = (v: NewsItem) => v.video!.thumbnail.replace("hqdefault", "maxresdefault");

export function Tutorials({ videos }: { videos: NewsItem[] }) {
  const [open, setOpen] = useState<ModalVideo | null>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const rail = useRef<HTMLDivElement>(null);

  const top = videos.slice(0, FEATURED);
  const rest = videos.slice(FEATURED);
  const autoplay = !paused && !reduce && !open && top.length > 1;

  // Rotación automática tipo "guía de TV"; se pausa al interactuar.
  useEffect(() => {
    if (!autoplay) return;
    const id = setTimeout(() => setActive((a) => (a + 1) % top.length), ROTATE_MS);
    return () => clearTimeout(id);
  }, [active, autoplay, top.length]);

  if (!videos.length) {
    return (
      <div className="empty">
        <p>No pudimos cargar los videos ahora mismo.</p>
      </div>
    );
  }

  const play = (v: NewsItem) => {
    if (v.video?.provider === "youtube" && v.video.id) {
      setOpen({ id: v.video.id, title: v.title, url: v.url });
    } else {
      window.open(v.url, "_blank", "noopener,noreferrer");
    }
  };

  const current = top[active] ?? top[0];
  const scrollRail = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <>
      <div className="cinema" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
        <button className="cinema-screen" onClick={() => play(current)} aria-label={`Reproducir: ${current.title}`}>
          <AnimatePresence initial={false}>
            <motion.img
              key={current.id}
              src={hires(current)}
              alt=""
              initial={{ opacity: 0, scale: 1.12 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 0.9 }, scale: { duration: 9, ease: "easeOut" } }}
              onError={(e) => {
                // No todos los videos tienen miniatura maxres
                const img = e.currentTarget;
                if (!img.src.includes("hqdefault")) img.src = current.video!.thumbnail;
              }}
            />
          </AnimatePresence>
          <div className="play">
            <span>
              <PlayIcon />
            </span>
          </div>
          <div className="cinema-caption">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <div className="card-meta">
                  <span className="badge badge-glass">{active === 0 ? "Nuevo" : `${active + 1} / ${top.length}`}</span>
                  {current.author && <span>{current.author}</span>}
                  {current.author && <span className="dot" />}
                  <time dateTime={current.publishedAt}>{shortDate(current.publishedAt)}</time>
                </div>
                <h3>{current.title}</h3>
              </motion.div>
            </AnimatePresence>
          </div>
        </button>

        <ol className="cinema-list">
          {top.map((v, i) => (
            <li key={v.id}>
              <button
                className="cinema-row"
                aria-current={i === active ? "true" : undefined}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => play(v)}
              >
                <span className="cinema-index mono">{String(i + 1).padStart(2, "0")}</span>
                <span className="thumb">
                  <img src={v.video!.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
                </span>
                <span className="cinema-row-text">
                  <span className="cinema-row-title">{v.title}</span>
                  <span className="card-meta">
                    <time dateTime={v.publishedAt}>{shortDate(v.publishedAt)}</time>
                  </span>
                </span>
                {i === active && autoplay && (
                  <span key={`p-${active}`} className="cinema-progress" style={{ animationDuration: `${ROTATE_MS}ms` }} />
                )}
              </button>
            </li>
          ))}
        </ol>
      </div>

      {rest.length > 0 && (
        <div className="rail-wrap">
          <div className="rail-head">
            <span className="mono">Más tutoriales</span>
            <div className="rail-nav">
              <button className="icon-btn" onClick={() => scrollRail(-1)} aria-label="Anteriores">
                <ChevronLeft />
              </button>
              <button className="icon-btn" onClick={() => scrollRail(1)} aria-label="Siguientes">
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="rail" ref={rail}>
            {rest.map((v, i) => (
              <motion.div
                key={v.id}
                className="rail-item"
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, ease: EASE, delay: Math.min(i, 4) * 0.07 }}
              >
                <NewsCard item={v} onPlay={play} />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>{open && <VideoModal key={open.id} video={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  );
}
