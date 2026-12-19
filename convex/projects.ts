import { v } from "convex/values";
import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assertServer } from "./auth";
import { projectKindValidator, statusValidator } from "./schema";

/** Forma pública de un proyecto (la misma que usa el frontend). */
const toProject = async (ctx: QueryCtx, p: Doc<"projects">) => ({
  id: p._id as string,
  name: p.name,
  tagline: p.tagline,
  kind: p.kind ?? ("code" as const),
  repoUrl: p.repoUrl,
  owner: p.owner,
  repo: p.repo,
  authorName: p.authorName,
  githubUser: p.githubUser,
  xUser: p.xUser,
  agentId: p.agentId,
  agentLive: p.agentLive,
  audioUrl: p.audioStorageId ? ((await ctx.storage.getUrl(p.audioStorageId)) ?? undefined) : undefined,
  demoUrl: p.demoUrl,
  deployUrl: p.deployUrl,
  products: p.products,
  repoDescription: p.repoDescription,
  stars: p.stars,
  language: p.language,
  status: p.status,
  createdAt: new Date(p._creationTime).toISOString(),
});

/** Público y en tiempo real: lo usa el showcase. */
export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("projects")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .order("desc")
      .take(500);
    return Promise.all(rows.map((p) => toProject(ctx, p)));
  },
});

/** Admin: todos, incluidos pendientes y ocultos. */
export const listAll = query({
  args: { serverSecret: v.string() },
  handler: async (ctx, { serverSecret }) => {
    assertServer(serverSecret);
    const rows = await ctx.db.query("projects").order("desc").take(1000);
    return Promise.all(rows.map((p) => toProject(ctx, p)));
  },
});

/** URL de un solo uso para que el navegador suba el audio directo a Convex storage. */
export const generateAudioUploadUrl = mutation({
  args: { serverSecret: v.string() },
  handler: async (ctx, { serverSecret }) => {
    assertServer(serverSecret);
    return ctx.storage.generateUploadUrl();
  },
});

type CreateFail = "duplicate" | "user_limit" | "device_limit" | "bad_audio";
const fail = (reason: CreateFail) => ({ ok: false as const, reason });

export const create = mutation({
  args: {
    serverSecret: v.string(),
    deviceId: v.string(),
    maxPerUser: v.number(),
    maxPerDevice: v.number(),
    maxAudioBytes: v.number(),
    name: v.string(),
    tagline: v.string(),
    kind: projectKindValidator,
    repoUrl: v.optional(v.string()),
    owner: v.optional(v.string()),
    repo: v.optional(v.string()),
    authorName: v.optional(v.string()),
    githubUser: v.optional(v.string()),
    xUser: v.optional(v.string()),
    agentId: v.optional(v.string()),
    agentLive: v.optional(v.boolean()),
    audioStorageId: v.optional(v.id("_storage")),
    demoUrl: v.optional(v.string()),
    deployUrl: v.optional(v.string()),
    linkKey: v.optional(v.string()),
    products: v.array(v.string()),
    repoDescription: v.optional(v.string()),
    stars: v.optional(v.number()),
    language: v.optional(v.string()),
    status: statusValidator,
  },
  handler: async (ctx, { serverSecret, deviceId, maxPerUser, maxPerDevice, maxAudioBytes, ...p }) => {
    assertServer(serverSecret);
    // Las mutaciones de Convex son transaccionales (serializables): todos los
    // chequeos + el insert son atómicos, así que envíos simultáneos no pasan el límite.
    const repoKey = p.owner && p.repo ? `${p.owner}/${p.repo}`.toLowerCase() : undefined;
    const githubUserKey = p.githubUser?.toLowerCase();
    const xUserKey = p.xUser?.toLowerCase();

    // --- Duplicados: el mismo repo, agente, link o audio no entra dos veces ---
    if (repoKey) {
      const dup = await ctx.db.query("projects").withIndex("by_repoKey", (q) => q.eq("repoKey", repoKey)).first();
      if (dup) return fail("duplicate");
    }
    if (p.agentId) {
      const dup = await ctx.db.query("projects").withIndex("by_agentId", (q) => q.eq("agentId", p.agentId)).first();
      if (dup) return fail("duplicate");
    }
    if (p.linkKey) {
      const dup = await ctx.db.query("projects").withIndex("by_linkKey", (q) => q.eq("linkKey", p.linkKey)).first();
      if (dup) return fail("duplicate");
    }

    // --- Audio: tiene que existir, ser audio y no pasarse del tamaño ---
    if (p.audioStorageId) {
      const meta = await ctx.db.system.get(p.audioStorageId);
      if (!meta) return fail("bad_audio");
      if (meta.size > maxAudioBytes || !meta.contentType?.startsWith("audio/")) {
        await ctx.storage.delete(p.audioStorageId);
        return fail("bad_audio");
      }
      const used = await ctx.db
        .query("projects")
        .withIndex("by_audioStorageId", (q) => q.eq("audioStorageId", p.audioStorageId))
        .first();
      if (used) return fail("bad_audio");
    }

    // --- Límite por persona (GitHub o, si no hay, X) ---
    if (githubUserKey) {
      const byUser = await ctx.db
        .query("projects")
        .withIndex("by_githubUserKey", (q) => q.eq("githubUserKey", githubUserKey))
        .take(maxPerUser);
      if (byUser.length >= maxPerUser) return fail("user_limit");
    }
    if (xUserKey) {
      const byX = await ctx.db
        .query("projects")
        .withIndex("by_xUserKey", (q) => q.eq("xUserKey", xUserKey))
        .take(maxPerUser);
      if (byX.length >= maxPerUser) return fail("user_limit");
    }

    const byDevice = await ctx.db
      .query("projects")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .take(maxPerDevice);
    if (byDevice.length >= maxPerDevice) return fail("device_limit");

    const id = await ctx.db.insert("projects", { ...p, repoKey, githubUserKey, xUserKey, deviceId });
    return { ok: true as const, id: id as string };
  },
});

export const setStatus = mutation({
  args: { serverSecret: v.string(), id: v.id("projects"), status: statusValidator },
  handler: async (ctx, { serverSecret, id, status }) => {
    assertServer(serverSecret);
    await ctx.db.patch(id, { status });
  },
});

export const remove = mutation({
  args: { serverSecret: v.string(), id: v.id("projects") },
  handler: async (ctx, { serverSecret, id }) => {
    assertServer(serverSecret);
    const p = await ctx.db.get(id);
    if (!p) return;
    if (p.audioStorageId) await ctx.storage.delete(p.audioStorageId);
    await ctx.db.delete(id);
  },
});

/**
 * Borra audios subidos que nunca se usaron (el envío falló o lo abandonaron).
 * Solo los que tienen más de 6 horas, para no tocar un envío en curso.
 */
export const cleanupOrphanAudio = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - 6 * 60 * 60 * 1000;
    const files = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff))
      .order("desc")
      .take(200);
    let removed = 0;
    for (const f of files) {
      const used = await ctx.db
        .query("projects")
        .withIndex("by_audioStorageId", (q) => q.eq("audioStorageId", f._id))
        .first();
      if (!used) {
        await ctx.storage.delete(f._id);
        removed++;
      }
    }
    return removed;
  },
});
