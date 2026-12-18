import "server-only";

export function parseRepo(input: string): { owner: string; repo: string } | null {
  const s = input.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const m =
    s.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/i) ??
    s.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (!m) return null;
  return { owner: m[1], repo: m[2] };
}

export interface RepoInfo {
  owner: string;
  repo: string;
  url: string;
  description?: string;
  stars: number;
  language?: string;
  isPrivate: boolean;
}

export type RepoResult = { ok: true; repo: RepoInfo } | { ok: false; reason: "not_found" | "unavailable" };

export async function fetchRepo(owner: string, repo: string): Promise<RepoResult> {
  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "user-agent": "ElevenLabsShowcase",
  };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return { ok: false, reason: "not_found" };
    if (!res.ok) return { ok: false, reason: "unavailable" };
    const j = await res.json();
    return {
      ok: true,
      repo: {
        owner: j.owner.login,
        repo: j.name,
        url: j.html_url,
        description: j.description ?? undefined,
        stars: j.stargazers_count ?? 0,
        language: j.language ?? undefined,
        isPrivate: !!j.private,
      },
    };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

export async function githubUserExists(user: string): Promise<boolean | null> {
  try {
    const headers: Record<string, string> = { "user-agent": "ElevenLabsShowcase" };
    if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 404) return false;
    return res.ok ? true : null;
  } catch {
    return null; // no se pudo verificar: no bloqueamos el submit
  }
}

/** Imagen de preview que GitHub genera para cada repo (1200×600). */
export const repoPreviewImage = (owner: string, repo: string) =>
  `https://opengraph.githubassets.com/1/${owner}/${repo}`;
