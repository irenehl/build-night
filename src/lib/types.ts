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

export interface Project {
  id: string;
  name: string;
  tagline: string;
  repoUrl: string;
  owner: string;
  repo: string;
  githubUser: string;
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
