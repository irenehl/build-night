export type NewsSource = "x" | "discord" | "youtube" | "changelog" | "blog" | "link";

export interface VideoInfo {
  provider: "youtube" | "x" | "other";
  /** YouTube video id, cuando aplica */
  id?: string;
  thumbnail: string;
}

export interface NewsItem {
  id: string;
  source: NewsSource;
  title: string;
  body?: string;
  url: string;
  image?: string;
  video?: VideoInfo;
  author?: string;
  tag?: string;
  publishedAt: string; // ISO
  /** true = agregado a mano / por sync, guardado en el store */
  stored?: boolean;
}

export type ProjectStatus = "published" | "pending" | "hidden";

/**
 * Dónde se construyó el proyecto:
 * - code: con código, tiene repo de GitHub
 * - elevenlabs: directo en la plataforma (Agents, Studio, Music…), sin repo
 * - nocode: con otra herramienta no-code (Lovable, n8n, Make…), sin repo
 */
export type ProjectKind = "code" | "elevenlabs" | "nocode";

export interface Project {
  id: string;
  name: string;
  tagline: string;
  kind: ProjectKind;
  /** Solo en proyectos con repo */
  repoUrl?: string;
  owner?: string;
  repo?: string;
  /** Nombre para mostrar. Si falta, se muestra @githubUser o @xUser. */
  authorName?: string;
  githubUser?: string;
  xUser?: string;
  /** Agente de ElevenAgents (agent_id) */
  agentId?: string;
  /** false = el autor no quiere que se hable con su agente desde el showcase (gasta sus créditos) */
  agentLive?: boolean;
  /** Audio de demo subido (URL servida por Convex) */
  audioUrl?: string;
  demoUrl?: string;
  /** App desplegada para probar el proyecto (Vercel, Netlify, etc.) */
  deployUrl?: string;
  products: string[];
  repoDescription?: string;
  stars?: number;
  language?: string;
  status: ProjectStatus;
  createdAt: string;
}

/** Lo que manda el servidor de Next.js al crear un proyecto. */
export type NewProject = Omit<Project, "id" | "createdAt" | "audioUrl"> & { audioStorageId?: string };
