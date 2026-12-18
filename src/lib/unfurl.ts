import "server-only";
import type { NewsItem, NewsSource } from "./types";
import { decodeEntities, stripTags, truncate } from "./text";
import { youTubeId } from "./youtube";

export { youTubeId };

/**
 * Convierte un link (post de X, video de YouTube, cualquier página) en un NewsItem
 * con título, texto e imagen de preview. No necesita API keys.
 */
export type Unfurled = Omit<NewsItem, "id" | "publishedAt"> & { publishedAt?: string };

const UA = "Mozilla/5.0 (compatible; ElevenLabsShowcase/1.0; +link preview)";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { "user-agent": UA, accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json() as Promise<T>;
}

function xStatus(raw: string): { user: string; id: string } | null {
  const m = raw.match(/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([\w]+)\/status(?:es)?\/(\d+)/i);
  return m ? { user: m[1], id: m[2] } : null;
}

function firstLine(text: string, max = 110) {
  const line = text.split("\n").find((l) => l.trim()) ?? text;
  return truncate(line.replace(/https?:\/\/\S+/g, "").trim() || text, max);
}

async function unfurlYouTube(url: string, id: string): Promise<Unfurled> {
  let title = "Video de YouTube";
  let author: string | undefined;
  try {
    const o = await getJson<{ title: string; author_name: string }>(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`,
    );
    title = o.title;
    author = o.author_name;
  } catch {}
  return {
    source: "youtube",
    title,
    url,
    author,
    video: { provider: "youtube", id, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` },
  };
}

interface FxTweet {
  tweet?: {
    url: string;
    text: string;
    created_timestamp?: number;
    author?: { name: string; screen_name: string };
    media?: {
      photos?: { url: string }[];
      videos?: { url: string; thumbnail_url: string }[];
    };
  };
}

async function unfurlX(url: string, user: string, id: string): Promise<Unfurled> {
  // 1) fxtwitter: incluye fotos y thumbnail de videos
  try {
    const { tweet } = await getJson<FxTweet>(`https://api.fxtwitter.com/${user}/status/${id}`);
    if (tweet) {
      const video = tweet.media?.videos?.[0];
      const yt = tweet.text.match(/https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\/\S+/)?.[0];
      const ytId = yt ? youTubeId(yt) : null;
      return {
        source: "x",
        title: firstLine(tweet.text),
        body: tweet.text,
        url: tweet.url ?? url,
        author: tweet.author ? `@${tweet.author.screen_name}` : `@${user}`,
        image: tweet.media?.photos?.[0]?.url,
        video: video
          ? { provider: "x", thumbnail: video.thumbnail_url }
          : ytId
            ? { provider: "youtube", id: ytId, thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` }
            : undefined,
        publishedAt: tweet.created_timestamp
          ? new Date(tweet.created_timestamp * 1000).toISOString()
          : undefined,
      };
    }
  } catch {}
  // 2) oEmbed oficial de X: solo texto
  const o = await getJson<{ html: string; author_name: string }>(
    `https://publish.twitter.com/oembed?omit_script=1&url=${encodeURIComponent(url)}`,
  );
  const text = stripTags(o.html.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "");
  return { source: "x", title: firstLine(text), body: text, url, author: `@${user}` };
}

function meta(html: string, key: string): string | undefined {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, "i");
  const m = html.match(re1) ?? html.match(re2);
  return m ? decodeEntities(m[1]) : undefined;
}

async function unfurlGeneric(url: string, source: NewsSource): Promise<Unfurled> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { "user-agent": UA },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  const html = (await res.text()).slice(0, 300_000);
  const title =
    meta(html, "og:title") ?? meta(html, "twitter:title") ?? stripTags(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? url);
  let image = meta(html, "og:image") ?? meta(html, "twitter:image");
  if (image && image.startsWith("/")) image = new URL(image, url).toString();
  return {
    source,
    title: truncate(title, 140),
    body: truncate(meta(html, "og:description") ?? meta(html, "description") ?? "", 260) || undefined,
    url,
    image,
    publishedAt: meta(html, "article:published_time"),
  };
}

export async function unfurl(rawUrl: string): Promise<Unfurled> {
  const url = rawUrl.trim();
  const parsed = new URL(url); // lanza si no es URL
  if (!/^https?:$/.test(parsed.protocol)) throw new Error("Solo links http(s)");

  const yt = youTubeId(url);
  if (yt) return unfurlYouTube(url, yt);

  const x = xStatus(url);
  if (x) return unfurlX(url, x.user, x.id);

  if (/(^|\.)discord(app)?\.(com|gg)$/.test(parsed.hostname)) {
    // Los mensajes de Discord no son públicos: el título/texto se completa a mano.
    return { source: "discord", title: "", url };
  }

  return unfurlGeneric(url, "link");
}
