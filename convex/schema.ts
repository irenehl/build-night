import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const sourceValidator = v.union(
  v.literal("x"),
  v.literal("discord"),
  v.literal("youtube"),
  v.literal("changelog"),
  v.literal("blog"),
  v.literal("link"),
);

export const projectKindValidator = v.union(v.literal("code"), v.literal("elevenlabs"), v.literal("nocode"));

export const statusValidator = v.union(v.literal("published"), v.literal("pending"), v.literal("hidden"));

export const videoValidator = v.object({
  provider: v.union(v.literal("youtube"), v.literal("x"), v.literal("other")),
  id: v.optional(v.string()),
  thumbnail: v.string(),
});

export default defineSchema({
  // Proyectos que sube la comunidad
  projects: defineTable({
    name: v.string(),
    tagline: v.string(),
    /** Sin valor = "code" (proyectos de antes de que existieran los otros tipos) */
    kind: v.optional(projectKindValidator),
    // Repo de GitHub: solo en proyectos con código
    repoUrl: v.optional(v.string()),
    owner: v.optional(v.string()),
    repo: v.optional(v.string()),
    /** "owner/repo" en minúsculas: evita duplicados aunque cambien las mayúsculas */
    repoKey: v.optional(v.string()),
    /** Nombre para mostrar (obligatorio en proyectos sin repo) */
    authorName: v.optional(v.string()),
    githubUser: v.optional(v.string()),
    /** githubUser en minúsculas: para el límite de proyectos por persona */
    githubUserKey: v.optional(v.string()),
    xUser: v.optional(v.string()),
    /** xUser en minúsculas: límite por persona cuando no hay GitHub */
    xUserKey: v.optional(v.string()),
    /** id aleatorio del navegador (cookie), para el límite por navegador */
    deviceId: v.optional(v.string()),
    /** Agente de ElevenAgents */
    agentId: v.optional(v.string()),
    /** false = no mostrar "Hablar con el agente" (cada llamada gasta créditos del autor) */
    agentLive: v.optional(v.boolean()),
    /** Audio de demo en Convex storage */
    audioStorageId: v.optional(v.id("_storage")),
    demoUrl: v.optional(v.string()),
    deployUrl: v.optional(v.string()),
    /** deployUrl normalizado: evita duplicados de proyectos no-code */
    linkKey: v.optional(v.string()),
    products: v.array(v.string()),
    repoDescription: v.optional(v.string()),
    stars: v.optional(v.number()),
    language: v.optional(v.string()),
    status: statusValidator,
  })
    .index("by_repoKey", ["repoKey"])
    .index("by_status", ["status"])
    .index("by_githubUserKey", ["githubUserKey"])
    .index("by_xUserKey", ["xUserKey"])
    .index("by_deviceId", ["deviceId"])
    .index("by_agentId", ["agentId"])
    .index("by_linkKey", ["linkKey"])
    .index("by_audioStorageId", ["audioStorageId"]),

  // Novedades agregadas a mano o por sync (X, Discord…). Los feeds RSS no se guardan.
  news: defineTable({
    externalId: v.string(),
    source: sourceValidator,
    title: v.string(),
    body: v.optional(v.string()),
    url: v.string(),
    image: v.optional(v.string()),
    video: v.optional(videoValidator),
    author: v.optional(v.string()),
    tag: v.optional(v.string()),
    publishedAt: v.number(), // ms
  })
    .index("by_externalId", ["externalId"])
    .index("by_publishedAt", ["publishedAt"]),

  // Items (de feeds o guardados) que el admin ocultó
  hiddenItems: defineTable({ itemId: v.string() }).index("by_itemId", ["itemId"]),

  // Contadores de rate limit (ventana fija). Las IPs se guardan como hash, nunca en claro.
  rateLimits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index("by_key", ["key"]),
});
