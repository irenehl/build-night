// Todo lo que cambia por evento vive aquí.
export const site = {
  eventName: "Ai Labs × ElevenLabs Community Showcase",
  /** Quién organiza: deja claro que no es un sitio oficial de ElevenLabs. */
  organizer: { name: "Ai Labs", url: "https://www.ailabs.sv" },
  eventDate: "2026",
  eventLocation: "",
  tagline: "Showcase comunitario de Ai Labs con ElevenLabs: lo nuevo de ElevenLabs y lo que la comunidad construye con ello.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  /** Regalo para asistentes: se muestra en el hero, la franja superior y el menú móvil. */
  perk: {
    url: "https://redeem.dhuezo.dev/",
    title: "¡Nos encanta tenerte en la Build Night!",
    body: "Aquí tienes el Plan Creator de ElevenLabs para que empieces a construir.",
    cta: "Reclamar Plan Creator",
    short: "Reclama tu Plan Creator gratis",
  },

  links: {
    x: "https://x.com/elevenlabs",
    xDevs: "https://x.com/ElevenLabsDevs",
    discord: "https://discord.gg/elevenlabs",
    youtube: "https://www.youtube.com/@elevenlabs",
    youtubeDevs: "https://www.youtube.com/@ElevenLabsDevs",
    docs: "https://elevenlabs.io/docs",
    signup: "https://elevenlabs.io/app/sign-up",
  },

  // Fuentes automáticas (públicas, sin API key)
  feeds: {
    youtubeChannels: [
      { id: "UC-ew9TfeD887qUSiWWAAj1w", name: "ElevenLabs" },
      { id: "UC9yH2AvG2IxvsWQkQoLqL0g", name: "ElevenLabs Developers" },
    ],
    changelog: "https://elevenlabs.io/docs/changelog.rss",
    blog: "https://elevenlabs.io/blog/rss.xml",
    // Minutos que se cachean los feeds en memoria
    ttlMinutes: 15,
  },

  // Límites de envío (sin login). La IP NO sirve como límite por persona:
  // en un evento todos comparten la IP pública del wifi.
  limits: {
    maxProjectsPerUser: 3, // por usuario de GitHub o de X (límite principal, en Convex)
    maxProjectsPerDevice: 3, // por navegador (cookie)
    // Anti-flood por IP: generoso, porque toda la sala sale por la misma IP
    submitAttemptsPerIp: Number(process.env.SUBMIT_IP_LIMIT ?? 120),
    submitWindowMinutes: 10,
    // Audio de demo (se sube directo a Convex storage)
    audioMaxMB: 10,
    audioUploadsPerDevice: 10, // por ventana de submitWindowMinutes
    // Login de admin
    loginAttemptsPerIp: 5,
    loginAttemptsGlobal: 30, // tope total: frena fuerza bruta aunque falsifiquen la IP
    loginWindowMinutes: 15,
  },

  products: [
    "Agents",
    "Text to Speech",
    "Speech to Text",
    "Voice Design",
    "Voice Cloning",
    "Voice Changer",
    "Music",
    "Sound Effects",
    "Dubbing",
    "Lipsync",
    "Voice Isolator",
    "Studio",
    "Otro",
  ],

  /**
   * Widget oficial para hablar con un agente desde el showcase.
   * Versión fija: no cambia sola en pleno evento.
   */
  agentWidgetScript: "https://unpkg.com/@elevenlabs/convai-widget-embed@0.29.1/dist/index.js",
} as const;

export type Product = (typeof site.products)[number];
