import type { NewsItem } from "@/lib/types";
import { SourceBadge } from "./brand";

/** Cinta infinita con los últimos titulares. Se pausa al pasar el cursor. */
export function Ticker({ items }: { items: NewsItem[] }) {
  if (!items.length) return null;
  const list = items.slice(0, 14);
  const row = (hidden: boolean) => (
    <ul className="ticker-row" aria-hidden={hidden || undefined}>
      {list.map((item) => (
        <li key={item.id}>
          <a href={item.url} target="_blank" rel="noreferrer" tabIndex={hidden ? -1 : undefined}>
            <SourceBadge source={item.source} />
            <span>{item.title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker" aria-label="Últimas novedades">
      <span className="ticker-label">
        <i className="live-dot" /> Ahora
      </span>
      <div className="ticker-track">
        <div className="ticker-move">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </div>
  );
}
