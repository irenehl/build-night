import "server-only";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { NewProject, NewsItem, Project, ProjectStatus } from "./types";

/**
 * Capa de datos: todo se guarda en Convex (ver /convex).
 * Las escrituras van con SHOWCASE_SERVER_SECRET, que solo conoce el servidor
 * de Next.js: el navegador nunca puede escribir directo en la base.
 */

function convex() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) throw new Error("Falta NEXT_PUBLIC_CONVEX_URL (corre `npx convex dev`).");
  return new ConvexHttpClient(url);
}

function serverSecret() {
  const s = process.env.SHOWCASE_SERVER_SECRET;
  if (!s) throw new Error("Falta SHOWCASE_SERVER_SECRET en las variables de entorno.");
  return s;
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Convex no acepta campos con valor undefined: se omiten. */
function compact<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

// ---------- Proyectos ----------

export async function listProjects(status?: "published"): Promise<Project[]> {
  return status === "published"
    ? convex().query(api.projects.listPublished, {})
    : convex().query(api.projects.listAll, { serverSecret: serverSecret() });
}

export type InsertResult = "ok" | "duplicate" | "user_limit" | "device_limit" | "bad_audio";

export async function insertProject(
  p: NewProject & { linkKey?: string },
  opts: { deviceId: string; maxPerUser: number; maxPerDevice: number; maxAudioBytes: number },
): Promise<InsertResult> {
  const { audioStorageId, ...rest } = p;
  const res = await convex().mutation(
    api.projects.create,
    compact({
      serverSecret: serverSecret(),
      ...opts,
      ...rest,
      audioStorageId: audioStorageId as Id<"_storage"> | undefined,
    }),
  );
  return res.ok ? "ok" : res.reason;
}

/** URL de un solo uso para subir un archivo directo a Convex storage. */
export async function createAudioUploadUrl(): Promise<string> {
  return convex().mutation(api.projects.generateAudioUploadUrl, { serverSecret: serverSecret() });
}

/** Cuenta un intento; false si se pasó del límite en la ventana. */
export async function rateLimit(key: string, limit: number, windowMinutes: number) {
  return convex().mutation(api.rateLimit.hit, {
    serverSecret: serverSecret(),
    key,
    limit,
    windowMs: windowMinutes * 60_000,
  });
}

export async function setProjectStatus(id: string, status: ProjectStatus) {
  await convex().mutation(api.projects.setStatus, {
    serverSecret: serverSecret(),
    id: id as Id<"projects">,
    status,
  });
}

export async function deleteProject(id: string) {
  await convex().mutation(api.projects.remove, { serverSecret: serverSecret(), id: id as Id<"projects"> });
}

// ---------- Novedades guardadas (X, Discord, manuales) ----------

export async function listNews(): Promise<NewsItem[]> {
  return convex().query(api.news.list, {});
}

/** Inserta o actualiza por id. Devuelve cuántos eran nuevos. */
export async function upsertNews(items: NewsItem[]): Promise<number> {
  if (!items.length) return 0;
  return convex().mutation(api.news.upsertMany, {
    serverSecret: serverSecret(),
    items: items.map((n) =>
      compact({
        externalId: n.id,
        source: n.source,
        title: n.title,
        body: n.body,
        url: n.url,
        image: n.image,
        video: n.video ? compact({ ...n.video }) : undefined,
        author: n.author,
        tag: n.tag,
        publishedAt: Date.parse(n.publishedAt) || Date.now(),
      }),
    ),
  });
}

export async function deleteNews(id: string) {
  await convex().mutation(api.news.remove, { serverSecret: serverSecret(), externalId: id });
}

// ---------- Items ocultos ----------

export async function listHidden(): Promise<Set<string>> {
  return new Set(await convex().query(api.hidden.list, {}));
}

export async function toggleHidden(id: string) {
  await convex().mutation(api.hidden.toggle, { serverSecret: serverSecret(), itemId: id });
}
