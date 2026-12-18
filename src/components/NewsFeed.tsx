"use client";

import { useMemo, useState } from "react";
import type { NewsItem, NewsSource } from "@/lib/types";
import { shortDate } from "@/lib/text";
import { SourceBadge, sourceLabel } from "./brand";
import { ArrowUpRight, PlayIcon } from "./icons";

const ORDER: NewsSource[] = ["x", "discord", "changelog", "blog", "link"];
const PAGE = 9;

export function NewsCard({ item }: { item: NewsItem }) {
  const media = item.video?.thumbnail ?? item.image;
  return (
    <a
      className={`card ${media ? "" : "card-textonly"}`}
      href={item.url}
      target="_blank"
      rel="noreferrer"
    >
      {media && (
        <div className="card-media">
          <img src={media} alt="" loading="lazy" referrerPolicy="no-referrer" />
          <SourceBadge source={item.source} floating />
          {item.video && (
            <div className="play">
              <span>
                <PlayIcon />
              </span>
            </div>
          )}
        </div>
      )}
      <div className="card-body">
        <div className="card-meta">
          {!media && <SourceBadge source={item.source} />}
          {item.author && <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{item.author}</span>}
          {item.author && <span className="dot" />}
          <time dateTime={item.publishedAt}>{shortDate(item.publishedAt)}</time>
        </div>
        <h3 className="h3">{item.title}</h3>
        {item.body && item.body !== item.title && <p className="card-text">{item.body}</p>}
        <div className="card-footer">
          <span className="card-link">
            {item.video ? "Ver video" : `Abrir en ${sourceLabel(item.source)}`}
            <ArrowUpRight />
          </span>
          {item.tag && <span className="tag">{item.tag}</span>}
        </div>
      </div>
    </a>
  );
}

export function NewsFeed({ items }: { items: NewsItem[] }) {
  const [filter, setFilter] = useState<NewsSource | "all">("all");
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(() => {
    const c = new Map<NewsSource, number>();
    items.forEach((i) => c.set(i.source, (c.get(i.source) ?? 0) + 1));
    return c;
  }, [items]);

  const filtered = filter === "all" ? items : items.filter((i) => i.source === filter);
  const visible = filtered.slice(0, limit);

  if (!items.length) {
    return (
      <div className="empty">
        <p>Todavía no hay novedades cargadas. Vuelve en un rato.</p>
      </div>
    );
  }

  return (
    <>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filtrar por fuente">
          <button
            className="chip"
            aria-pressed={filter === "all"}
            onClick={() => {
              setFilter("all");
              setLimit(PAGE);
            }}
          >
            Todo <span className="chip-count">{items.length}</span>
          </button>
          {ORDER.filter((s) => counts.get(s)).map((s) => (
            <button
              key={s}
              className="chip"
              aria-pressed={filter === s}
              onClick={() => {
                setFilter(s);
                setLimit(PAGE);
              }}
            >
              {sourceLabel(s)} <span className="chip-count">{counts.get(s)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid">
        {visible.map((item) => (
          <NewsCard key={item.id} item={item} />
        ))}
      </div>
      {filtered.length > limit && (
        <div className="more">
          <button className="btn btn-secondary" onClick={() => setLimit((l) => l + PAGE)}>
            Ver más novedades
          </button>
        </div>
      )}
    </>
  );
}
