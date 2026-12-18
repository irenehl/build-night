"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "./icons";

export interface ModalVideo {
  id: string; // YouTube id
  title: string;
  url: string;
}

export function VideoModal({ video, onClose }: { video: ModalVideo; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={video.title} onClick={onClose}>
      <div className="modal-inner" onClick={(e) => e.stopPropagation()}>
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
      </div>
    </div>
  );
}
