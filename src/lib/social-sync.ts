import "server-only";
import { upsertNews } from "./store";
import type { NewsItem } from "./types";
import { truncate } from "./text";
import { youTubeId } from "./unfurl";

/**
 * Sync automático opcional de Discord y X. Cada uno se activa solo si sus
 * variables de entorno están configuradas (ver .env.example).
 */

export const discordConfigured = () =>
  !!process.env.DISCORD_BOT_TOKEN && !!process.env.DISCORD_CHANNEL_IDS;
export const xConfigured = () => !!process.env.X_BEARER_TOKEN;

const ytThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

function cleanDiscord(md: string) {
  return md
    .replace(/<a?:\w+:\d+>/g, "") // emojis custom
    .replace(/<[@#][!&]?\d+>/g, "") // menciones
    .replace(/^#+\s*/gm, "")
    .replace(/\*\*|__|~~/g, "")
    .trim();
}

function firstLine(text: string) {
  const line = text.split("\n").find((l) => l.trim()) ?? text;
  return truncate(line.replace(/https?:\/\/\S+/g, "").trim() || "Anuncio en Discord", 110);
}

interface DiscordMessage {
  id: string;
  channel_id: string;
  content: string;
  timestamp: string;
  author: { username: string; global_name?: string };
  attachments: { url: string; content_type?: string }[];
  embeds: { url?: string; title?: string; description?: string; image?: { url: string }; thumbnail?: { url: string } }[];
}

async function fetchDiscord(): Promise<NewsItem[]> {
  const token = process.env.DISCORD_BOT_TOKEN!;
  const guild = process.env.DISCORD_GUILD_ID;
  const channels = process.env.DISCORD_CHANNEL_IDS!.split(",").map((s) => s.trim()).filter(Boolean);
  const out: NewsItem[] = [];
  for (const ch of channels) {
    const res = await fetch(`https://discord.com/api/v10/channels/${ch}/messages?limit=25`, {
      headers: { authorization: `Bot ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`);
    const msgs = (await res.json()) as DiscordMessage[];
    for (const m of msgs) {
      const embed = m.embeds[0];
      const text = cleanDiscord(m.content || embed?.description || "");
      if (!text && !embed?.title) continue;
      const links = [...(m.content.match(/https?:\/\/\S+/g) ?? []), ...m.embeds.map((e) => e.url ?? "")];
      const yt = links.map((l) => youTubeId(l)).find(Boolean);
      const img =
        m.attachments.find((a) => a.content_type?.startsWith("image/"))?.url ?? embed?.image?.url ?? embed?.thumbnail?.url;
      out.push({
        id: `discord:${m.id}`,
        source: "discord",
        title: embed?.title && !m.content ? embed.title : firstLine(text),
        body: truncate(text, 400),
        url: guild ? `https://discord.com/channels/${guild}/${m.channel_id}/${m.id}` : "https://discord.gg/elevenlabs",
        image: yt ? undefined : img,
        video: yt ? { provider: "youtube", id: yt, thumbnail: ytThumb(yt) } : undefined,
        author: m.author.global_name ?? m.author.username,
        publishedAt: new Date(m.timestamp).toISOString(),
      });
    }
  }
  return out;
}

interface XTweet {
  id: string;
  text: string;
  created_at: string;
  author_id: string;
  attachments?: { media_keys?: string[] };
}
interface XMedia {
  media_key: string;
  type: "photo" | "video" | "animated_gif";
  url?: string;
  preview_image_url?: string;
}

async function fetchX(): Promise<NewsItem[]> {
  const token = process.env.X_BEARER_TOKEN!;
  const usernames = (process.env.X_USERNAMES ?? "elevenlabs,ElevenLabsDevs").split(",").map((s) => s.trim());
  const headers = { authorization: `Bearer ${token}` };
  const usersRes = await fetch(`https://api.x.com/2/users/by?usernames=${usernames.join(",")}`, {
    headers,
    cache: "no-store",
  });
  if (!usersRes.ok) throw new Error(`X ${usersRes.status}: ${await usersRes.text()}`);
  const users = ((await usersRes.json()).data ?? []) as { id: string; username: string }[];

  const out: NewsItem[] = [];
  for (const u of users) {
    const params = new URLSearchParams({
      max_results: "10",
      exclude: "replies,retweets",
      "tweet.fields": "created_at,attachments",
      expansions: "attachments.media_keys",
      "media.fields": "type,url,preview_image_url",
    });
    const res = await fetch(`https://api.x.com/2/users/${u.id}/tweets?${params}`, { headers, cache: "no-store" });
    if (!res.ok) throw new Error(`X ${res.status}: ${await res.text()}`);
    const j = (await res.json()) as { data?: XTweet[]; includes?: { media?: XMedia[] } };
    const media = new Map((j.includes?.media ?? []).map((m) => [m.media_key, m]));
    for (const t of j.data ?? []) {
      const ms = (t.attachments?.media_keys ?? []).map((k) => media.get(k)).filter(Boolean) as XMedia[];
      const vid = ms.find((m) => m.type !== "photo");
      const photo = ms.find((m) => m.type === "photo");
      const ytLink = t.text.match(/https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\/\S+/)?.[0];
      const yt = ytLink ? youTubeId(ytLink) : null;
      out.push({
        id: `x:${t.id}`,
        source: "x",
        title: firstLine(t.text),
        body: t.text,
        url: `https://x.com/${u.username}/status/${t.id}`,
        author: `@${u.username}`,
        image: photo?.url,
        video: vid?.preview_image_url
          ? { provider: "x", thumbnail: vid.preview_image_url }
          : yt
            ? { provider: "youtube", id: yt, thumbnail: ytThumb(yt) }
            : undefined,
        publishedAt: new Date(t.created_at).toISOString(),
      });
    }
  }
  return out;
}

const upsert = upsertNews;

export async function syncDiscord() {
  if (!discordConfigured()) return { ok: false as const, error: "Discord no está configurado" };
  try {
    return { ok: true as const, added: await upsert(await fetchDiscord()) };
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
}

export async function syncX() {
  if (!xConfigured()) return { ok: false as const, error: "X no está configurado" };
  try {
    return { ok: true as const, added: await upsert(await fetchX()) };
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
}
