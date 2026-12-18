"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type ReactNode, type Ref } from "react";
import type { NewsItem, NewsSource } from "@/lib/types";
import { shortDate } from "@/lib/text";
import { SourceBadge, sourceLabel } from "./brand";
import { EASE } from "./fx/motion";
import { ArrowUpRight, PlayIcon } from "./icons";

const ORDER: NewsSource[] = ["x", "discord", "changelog", "blog", "link"];
const PAGE = 9;

export function NewsCard({ item, onPlay }: { item: NewsItem; onPlay?: (item: NewsItem) => void }) {
  const media = item.video?.thumbnail ?? item.image;
  return (
    <a
      className={`card ${media ? "" : "card-textonly"}`}
      data-fx="tilt"
      href={item.url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        if (onPlay && item.video?.provider === "youtube" && item.video.id) {
          e.preventDefault();
          onPlay(item);
        }
      }}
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

/** Ítem de grilla con entrada al hacer scroll, salida y reacomodo animados. */
export function GridItem({ index, children, ref }: { index: number; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  // AnimatePresence en modo popLayout necesita el ref del nodo DOM
  return (
    <motion.div
      ref={ref}
      layout
      className="grid-item"
      initial={{ opacity: 0, y: 36, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.7, ease: EASE, delay: (index % 3) * 0.08 }}
    >
      {children}
    </motion.div>
  );
}

/** Chips de filtro con una pastilla que se desliza a la opción activa. */
export function FilterChips<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} className="chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {value === o.value && (
            <motion.span layoutId={`chip-${id}`} className="chip-pill" transition={{ type: "spring", stiffness: 480, damping: 36 }} />
          )}
          <span className="chip-label">
            {o.label}
            {o.count !== undefined && <span className="chip-count">{o.count}</span>}
          </span>
        </button>
      ))}
    </div>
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
        <FilterChips<NewsSource | "all">
          id="news"
          label="Filtrar por fuente"
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setLimit(PAGE);
          }}
          options={[
            { value: "all", label: "Todo", count: items.length },
            ...ORDER.filter((s) => counts.get(s)).map((s) => ({ value: s, label: sourceLabel(s), count: counts.get(s) })),
          ]}
        />
      </div>
      <div className="grid">
        <AnimatePresence mode="popLayout">
          {visible.map((item, i) => (
            <GridItem key={item.id} index={i}>
              <NewsCard item={item} />
            </GridItem>
          ))}
        </AnimatePresence>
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
