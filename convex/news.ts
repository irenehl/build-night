import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assertServer } from "./auth";
import { sourceValidator, videoValidator } from "./schema";

const toNewsItem = (n: Doc<"news">) => ({
  id: n.externalId,
  source: n.source,
  title: n.title,
  body: n.body,
  url: n.url,
  image: n.image,
  video: n.video,
  author: n.author,
  tag: n.tag,
  publishedAt: new Date(n.publishedAt).toISOString(),
  stored: true,
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("news").withIndex("by_publishedAt").order("desc").take(300);
    return rows.map(toNewsItem);
  },
});

const newsInput = v.object({
  externalId: v.string(),
  source: sourceValidator,
  title: v.string(),
  body: v.optional(v.string()),
  url: v.string(),
  image: v.optional(v.string()),
  video: v.optional(videoValidator),
  author: v.optional(v.string()),
  tag: v.optional(v.string()),
  publishedAt: v.number(),
});

/** Inserta o actualiza por externalId. Devuelve cuántos eran nuevos. */
export const upsertMany = mutation({
  args: { serverSecret: v.string(), items: v.array(newsInput) },
  handler: async (ctx, { serverSecret, items }) => {
    assertServer(serverSecret);
    let added = 0;
    for (const item of items) {
      const existing = await ctx.db
        .query("news")
        .withIndex("by_externalId", (q) => q.eq("externalId", item.externalId))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, item);
      } else {
        await ctx.db.insert("news", item);
        added++;
      }
    }
    return added;
  },
});

export const remove = mutation({
  args: { serverSecret: v.string(), externalId: v.string() },
  handler: async (ctx, { serverSecret, externalId }) => {
    assertServer(serverSecret);
    const doc = await ctx.db
      .query("news")
      .withIndex("by_externalId", (q) => q.eq("externalId", externalId))
      .first();
    if (doc) await ctx.db.delete(doc._id);
  },
});
