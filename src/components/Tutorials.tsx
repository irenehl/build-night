"use client";

import { useState } from "react";
import type { NewsItem } from "@/lib/types";
import { shortDate } from "@/lib/text";
import { NewsCard } from "./NewsFeed";
import { PlayIcon } from "./icons";
import { VideoModal, type ModalVideo } from "./VideoModal";

const PAGE = 6;

export function Tutorials({ videos }: { videos: NewsItem[] }) {
  const [open, setOpen] = useState<ModalVideo | null>(null);
  const [limit, setLimit] = useState(PAGE);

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

  const [featured, ...rest] = videos;
  const side = rest.slice(0, 4);
  const grid = rest.slice(4);

  return (
    <>
      <div className="video-layout">
        <button className="video-featured" onClick={() => play(featured)} aria-label={`Reproducir: ${featured.title}`}>
          <img src={featured.video!.thumbnail.replace("hqdefault", "maxresdefault")} alt="" onError={(e) => {
            // No todos los videos tienen miniatura maxres
            const img = e.currentTarget;
            if (!img.src.includes("hqdefault")) img.src = featured.video!.thumbnail;
          }} />
          <div className="play">
            <span>
              <PlayIcon />
            </span>
          </div>
          <div className="video-featured-caption">
            <div className="card-meta">
              <span className="badge" style={{ background: "rgb(255 255 255 / 0.14)", borderColor: "transparent", color: "#fff" }}>
                Nuevo
              </span>
              {featured.author && <span>{featured.author}</span>}
              {featured.author && <span className="dot" />}
              <time dateTime={featured.publishedAt}>{shortDate(featured.publishedAt)}</time>
            </div>
            <h3>{featured.title}</h3>
          </div>
        </button>

        <div className="video-list">
          {side.map((v) => (
            <button key={v.id} className="video-row" onClick={() => play(v)}>
              <div className="thumb">
                <img src={v.video!.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
                <div className="play">
                  <span>
                    <PlayIcon />
                  </span>
                </div>
              </div>
              <div>
                <h4>{v.title}</h4>
                <div className="card-meta">
                  {v.author && <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{v.author}</span>}
                  {v.author && <span className="dot" />}
                  <time dateTime={v.publishedAt}>{shortDate(v.publishedAt)}</time>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {grid.length > 0 && (
        <div className="grid">
          {grid.slice(0, limit).map((v) => (
            <div
              key={v.id}
              onClickCapture={(e) => {
                if (v.video?.provider === "youtube") {
                  e.preventDefault();
                  play(v);
                }
              }}
              style={{ display: "contents" }}
            >
              <NewsCard item={v} />
            </div>
          ))}
        </div>
      )}

      {grid.length > limit && (
        <div className="more">
          <button className="btn btn-secondary" onClick={() => setLimit((l) => l + PAGE)}>
            Ver más tutoriales
          </button>
        </div>
      )}

      {open && <VideoModal video={open} onClose={() => setOpen(null)} />}
    </>
  );
}
