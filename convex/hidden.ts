import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer } from "./auth";

export const list = query({
  args: {},
  handler: async (ctx) => (await ctx.db.query("hiddenItems").take(2000)).map((h) => h.itemId),
});

export const toggle = mutation({
  args: { serverSecret: v.string(), itemId: v.string() },
  handler: async (ctx, { serverSecret, itemId }) => {
    assertServer(serverSecret);
    const existing = await ctx.db
      .query("hiddenItems")
      .withIndex("by_itemId", (q) => q.eq("itemId", itemId))
      .first();
    if (existing) await ctx.db.delete(existing._id);
    else await ctx.db.insert("hiddenItems", { itemId });
  },
});
