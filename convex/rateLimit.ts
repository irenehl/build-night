import { v } from "convex/values";
import { internalMutation, mutation } from "./_generated/server";
import { assertServer } from "./auth";

/**
 * Rate limit de ventana fija, atómico. Cuenta un intento y dice si está permitido.
 * `key` ya viene hasheada desde el servidor (ej. "login:ip:<hash>").
 */
export const hit = mutation({
  args: { serverSecret: v.string(), key: v.string(), limit: v.number(), windowMs: v.number() },
  handler: async (ctx, { serverSecret, key, limit, windowMs }) => {
    assertServer(serverSecret);
    const now = Date.now();
    const row = await ctx.db
      .query("rateLimits")
      .withIndex("by_key", (q) => q.eq("key", key))
      .first();
    if (!row || now - row.windowStart >= windowMs) {
      if (row) await ctx.db.patch(row._id, { windowStart: now, count: 1 });
      else await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
      return { ok: true, retryAfterMs: 0 };
    }
    if (row.count >= limit) return { ok: false, retryAfterMs: row.windowStart + windowMs - now };
    await ctx.db.patch(row._id, { count: row.count + 1 });
    return { ok: true, retryAfterMs: 0 };
  },
});

/** Borra contadores de más de 1 día (lo llama convex/crons.ts). Interno: no se puede llamar desde afuera. */
export const cleanup = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const rows = await ctx.db.query("rateLimits").take(1000);
    let deleted = 0;
    for (const r of rows) {
      if (r.windowStart < cutoff) {
        await ctx.db.delete(r._id);
        deleted++;
      }
    }
    return deleted;
  },
});
