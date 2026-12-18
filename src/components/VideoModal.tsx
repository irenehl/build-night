"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { EASE } from "./fx/motion";
import { ArrowUpRight } from "./icons";

export interface ModalVideo {
  id: string; // YouTube id
  title: string;
  url: string;
}

/** Usar dentro de <AnimatePresence> para que la salida también se anime. */
export function VideoModal({ video, onClose }: { video: ModalVideo; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <motion.div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className="modal-inner"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.92, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <div className="modal-frame">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <div className="modal-bar">
          <h3>{video.title}</h3>
          <div style={{ display: "flex", gap: 8 }}>
            <a className="btn btn-secondary btn-sm" href={video.url} target="_blank" rel="noreferrer">
              Abrir en YouTube <ArrowUpRight />
            </a>
            <button ref={closeRef} className="btn btn-primary btn-sm" style={{ background: "#fff", color: "#000" }} onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
