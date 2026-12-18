import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assertServer } from "./auth";
import { statusValidator } from "./schema";

/** Forma pública de un proyecto (la misma que usa el frontend). */
const toProject = (p: Doc<"projects">) => ({
  id: p._id as string,
  name: p.name,
  tagline: p.tagline,
  repoUrl: p.repoUrl,
  owner: p.owner,
  repo: p.repo,
  githubUser: p.githubUser,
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
    return rows.map(toProject);
  },
});

/** Admin: todos, incluidos pendientes y ocultos. */
export const listAll = query({
  args: { serverSecret: v.string() },
  handler: async (ctx, { serverSecret }) => {
    assertServer(serverSecret);
    const rows = await ctx.db.query("projects").order("desc").take(1000);
    return rows.map(toProject);
  },
});

export const create = mutation({
  args: {
    serverSecret: v.string(),
    deviceId: v.string(),
    maxPerUser: v.number(),
    maxPerDevice: v.number(),
    name: v.string(),
    tagline: v.string(),
    repoUrl: v.string(),
    owner: v.string(),
    repo: v.string(),
    githubUser: v.string(),
    demoUrl: v.optional(v.string()),
    deployUrl: v.optional(v.string()),
    products: v.array(v.string()),
    repoDescription: v.optional(v.string()),
    stars: v.optional(v.number()),
    language: v.optional(v.string()),
    status: statusValidator,
  },
  handler: async (ctx, { serverSecret, deviceId, maxPerUser, maxPerDevice, ...p }) => {
    assertServer(serverSecret);
    // Las mutaciones de Convex son transaccionales (serializables): todos los
    // chequeos + el insert son atómicos, así que envíos simultáneos no pasan el límite.
    const repoKey = `${p.owner}/${p.repo}`.toLowerCase();
    const githubUserKey = p.githubUser.toLowerCase();

    const existing = await ctx.db
      .query("projects")
      .withIndex("by_repoKey", (q) => q.eq("repoKey", repoKey))
      .first();
    if (existing) return { ok: false as const, reason: "duplicate" as const };

    const byUser = await ctx.db
      .query("projects")
      .withIndex("by_githubUserKey", (q) => q.eq("githubUserKey", githubUserKey))
      .take(maxPerUser);
    if (byUser.length >= maxPerUser) return { ok: false as const, reason: "user_limit" as const };

    const byDevice = await ctx.db
      .query("projects")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .take(maxPerDevice);
    if (byDevice.length >= maxPerDevice) return { ok: false as const, reason: "device_limit" as const };

    const id = await ctx.db.insert("projects", { ...p, repoKey, githubUserKey, deviceId });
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
    await ctx.db.delete(id);
  },
});
