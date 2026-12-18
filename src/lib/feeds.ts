import "server-only";
import { site } from "@/config/site";
import { listHidden, listNews } from "./store";
import type { NewsItem } from "./types";
import { slugify, stripTags, truncate, xmlAttr, xmlBlocks, xmlTag } from "./text";

const UA = "ElevenLabsShowcase/1.0 (+feed reader)";
const TTL = site.feeds.ttlMinutes * 60_000;
const cache = new Map<string, { at: number; data: NewsItem[] }>();

/** Cache en memoria; si la fuente falla se sirve lo último que funcionó. */
async function cached(key: string, load: () => Promise<NewsItem[]>): Promise<NewsItem[]> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  try {
    const data = await load();
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch (err) {
    console.warn(`[feeds] ${key} falló:`, (err as Error).message);
    return hit?.data ?? [];
  }
}

export function clearFeedCache() {
  cache.clear();
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { "user-agent": UA },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

const toIso = (s?: string) => {
  const d = s ? new Date(s) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

// ---------- YouTube (RSS por canal) ----------

/** Primer párrafo de la descripción, sin links ni "Learn more:" / redes. */
function cleanYouTubeDescription(desc: string): string | undefined {
  const para = desc.split(/\n\s*\n/)[0] ?? "";
  const beforeLinks = para.split(/https?:\/\//)[0];
  const text = beforeLinks
    .replace(/(learn more|try it|read more|get started|sign up|build[^:\n]*)\s*[:→\-–]*\s*$/i, "")
    .replace(/[\s:→\-–]+$/, "")
    .trim();
  return text.length > 12 ? truncate(text, 220) : undefined;
}

async function loadYouTube(channelId: string, channelName: string): Promise<NewsItem[]> {
  const xml = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
  return xmlBlocks(xml, "entry")
    .map((entry): NewsItem | null => {
      const videoId = xmlTag(entry, "yt:videoId");
      const url = xmlAttr(entry, "link", "href") ?? `https://www.youtube.com/watch?v=${videoId}`;
      if (!videoId || url.includes("/shorts/")) return null; // sin Shorts
      return {
        id: `yt:${videoId}`,
        source: "youtube",
        title: xmlTag(entry, "title") ?? "Video",
        body: cleanYouTubeDescription(xmlTag(entry, "media:description") ?? ""),
        url,
        author: channelName,
        video: {
          provider: "youtube",
          id: videoId,
          thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        },
        publishedAt: toIso(xmlTag(entry, "published")),
      };
    })
    .filter((x): x is NewsItem => x !== null);
}

// ---------- Changelog de docs (un item por fecha, varias features con <h3>) ----------

const SKIP_SECTIONS = /^(api|sdks?|sdk releases|python sdk|javascript sdk|typescript sdk|bug fixes|deprecations?)$/i;

async function loadChangelog(): Promise<NewsItem[]> {
  const xml = await fetchText(site.feeds.changelog);
  const out: NewsItem[] = [];
  for (const item of xmlBlocks(xml, "item").slice(0, 6)) {
    const link = xmlTag(item, "link") ?? "https://elevenlabs.io/docs/changelog";
    const publishedAt = toIso(xmlTag(item, "pubDate"));
    const html = xmlTag(item, "content:encoded") ?? "";
    const sections = html.split(/<h3[^>]*>/i).slice(1);
    for (const section of sections) {
      const [rawTitle, rest = ""] = section.split(/<\/h3>/i);
      const title = stripTags(rawTitle);
      if (!title || SKIP_SECTIONS.test(title)) continue;
      const firstP = rest.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "";
      out.push({
        id: `cl:${link}#${slugify(title)}`,
        source: "changelog",
        title,
        body: truncate(stripTags(firstP), 260),
        url: link,
        tag: "Changelog",
        publishedAt,
      });
    }
  }
  return out;
}

// ---------- Blog ----------

async function loadBlog(): Promise<NewsItem[]> {
  const xml = await fetchText(site.feeds.blog);
  return xmlBlocks(xml, "item")
    .slice(0, 12)
    .map((item) => {
      const url = xmlTag(item, "link") ?? "https://elevenlabs.io/blog";
      return {
        id: `blog:${url}`,
        source: "blog" as const,
        title: xmlTag(item, "title") ?? "",
        body: truncate(stripTags(xmlTag(item, "description") ?? ""), 220),
        url,
        image: xmlAttr(item, "media:content", "url"),
        tag: xmlTag(item, "category"),
        author: xmlTag(item, "dc:creator"),
        publishedAt: toIso(xmlTag(item, "pubDate")),
      };
    });
}

// ---------- API pública del módulo ----------

const byDate = (a: NewsItem, b: NewsItem) => b.publishedAt.localeCompare(a.publishedAt);

export async function getAutoItems(): Promise<NewsItem[]> {
  const lists = await Promise.all([
    ...site.feeds.youtubeChannels.map((c) => cached(`yt:${c.id}`, () => loadYouTube(c.id, c.name))),
    cached("changelog", loadChangelog),
    cached("blog", loadBlog),
  ]);
  // Mismo video publicado en ambos canales → nos quedamos con el primero
  const seen = new Set<string>();
  return lists
    .flat()
    .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
    .sort(byDate);
}

/** Todo junto: feeds automáticos + lo guardado (X, Discord, manual) − lo oculto. */
export async function getAllItems(): Promise<NewsItem[]> {
  const [auto, stored, hidden] = await Promise.all([getAutoItems(), listNews(), listHidden()]);
  return [...stored, ...auto].filter((i) => !hidden.has(i.id)).sort(byDate);
}

export async function getHomeData() {
  const items = await getAllItems();
  const videos = items.filter((i) => i.video);
  // En novedades no repetimos los videos del RSS de YouTube (ya están en Tutoriales);
  // un post de X/Discord con video sí aparece en ambos.
  const news = items.filter((i) => i.source !== "youtube");
  return { news, videos };
}
