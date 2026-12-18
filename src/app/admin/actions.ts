"use server";

import { revalidatePath } from "next/cache";
import { site } from "@/config/site";
import { login, logout, requireAdmin } from "@/lib/auth";
import { getClientIp, hashKey } from "@/lib/client-id";
import { clearFeedCache } from "@/lib/feeds";
import { syncDiscord, syncX } from "@/lib/social-sync";
import { deleteNews, deleteProject, newId, rateLimit, setProjectStatus, toggleHidden, upsertNews } from "@/lib/store";
import type { NewsItem, NewsSource, ProjectStatus } from "@/lib/types";
import { unfurl, youTubeId } from "@/lib/unfurl";

export interface ActionState {
  ok?: boolean;
  message?: string;
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  // Antes de comparar la contraseña: límite por IP y un tope global.
  // El global frena la fuerza bruta aunque alguien falsifique la IP.
  const L = site.limits;
  const ipKey = `login:ip:${hashKey(await getClientIp())}`;
  const [perIp, global] = await Promise.all([
    rateLimit(ipKey, L.loginAttemptsPerIp, L.loginWindowMinutes),
    rateLimit("login:global", L.loginAttemptsGlobal, L.loginWindowMinutes),
  ]);
  if (!perIp.ok || !global.ok) {
    const mins = Math.ceil(Math.max(perIp.retryAfterMs, global.retryAfterMs) / 60_000);
    return { ok: false, message: `Demasiados intentos. Espera ${mins} min e intenta de nuevo.` };
  }
  const ok = await login(str(fd, "password"));
  if (!ok) return { ok: false, message: "Contraseña incorrecta." };
  revalidatePath("/admin");
  return { ok: true };
}

export async function logoutAction() {
  await logout();
  revalidatePath("/admin");
}

/** Agrega una novedad desde un link (X, YouTube, blog…) o a mano (Discord). */
export async function addNewsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const url = str(fd, "url");
  const titleOverride = str(fd, "title");
  const bodyOverride = str(fd, "body");
  const imageOverride = str(fd, "image");
  const sourceOverride = str(fd, "source") as NewsSource | "";

  if (!url) return { ok: false, message: "Falta el link." };

  let base: Awaited<ReturnType<typeof unfurl>>;
  try {
    base = await unfurl(url);
  } catch (e) {
    if (!titleOverride) {
      return { ok: false, message: `No pudimos leer el link (${(e as Error).message}). Escribe el título a mano.` };
    }
    base = { source: "link", title: "", url };
  }

  const title = titleOverride || base.title;
  if (!title) {
    return { ok: false, message: "Este link no tiene preview público (Discord). Escribe un título y texto." };
  }

  const ytInBody = !base.video && bodyOverride.match(/https?:\/\/\S*(youtube\.com|youtu\.be)\S*/)?.[0];
  const ytId = ytInBody ? youTubeId(ytInBody) : null;

  const item: NewsItem = {
    ...base,
    id: newId("n"),
    source: sourceOverride || base.source,
    title,
    body: bodyOverride || base.body,
    image: imageOverride || base.image,
    video: base.video ?? (ytId ? { provider: "youtube", id: ytId, thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` } : undefined),
    publishedAt: base.publishedAt ?? new Date().toISOString(),
  };

  await upsertNews([item]);
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, message: `Agregado: “${item.title}”` };
}

export async function deleteNewsAction(id: string) {
  await requireAdmin();
  await deleteNews(id);
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function toggleHiddenAction(id: string) {
  await requireAdmin();
  await toggleHidden(id);
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function setProjectStatusAction(id: string, status: ProjectStatus) {
  await requireAdmin();
  await setProjectStatus(id, status);
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function deleteProjectAction(id: string) {
  await requireAdmin();
  await deleteProject(id);
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function syncAction(kind: "discord" | "x" | "feeds"): Promise<ActionState> {
  await requireAdmin();
  if (kind === "feeds") {
    clearFeedCache();
    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true, message: "Feeds de YouTube, changelog y blog recargados." };
  }
  const r = kind === "discord" ? await syncDiscord() : await syncX();
  revalidatePath("/");
  revalidatePath("/admin");
  return r.ok ? { ok: true, message: `${r.added} novedades nuevas desde ${kind === "x" ? "X" : "Discord"}.` } : { ok: false, message: r.error };
}
