"use server";

import { revalidatePath } from "next/cache";
import { site } from "@/config/site";
import { fetchRepo, githubUserExists, parseRepo } from "@/lib/github";
import { getClientIp, getOrCreateDeviceId, hashKey } from "@/lib/client-id";
import { insertProject, rateLimit } from "@/lib/store";


/**
 * Normaliza un link http(s): agrega https:// si falta y rechaza otros
 * esquemas (javascript:, data:, etc.). null = inválido.
 */
function httpUrl(input: string): string | null {
  if (input.length > 300) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(input) ? input : `https://${input}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".") || u.username || u.password) return null;
    return u.href;
  } catch {
    return null;
  }
}

export interface SubmitState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Partial<Record<"name" | "repo" | "githubUser" | "tagline" | "demoUrl" | "deployUrl" | "products", string>>;
  pending?: boolean; // quedó en revisión
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function submitProject(_prev: SubmitState, fd: FormData): Promise<SubmitState> {
  if (str(fd, "website")) return { status: "success" }; // honeypot: bots

  const L = site.limits;
  const ipKey = `submit:ip:${hashKey(await getClientIp())}`;
  const rl = await rateLimit(ipKey, L.submitAttemptsPerIp, L.submitWindowMinutes);
  if (!rl.ok) {
    return { status: "error", message: "Hay demasiados envíos desde esta red ahora mismo. Espera unos minutos e intenta de nuevo." };
  }
  const deviceId = await getOrCreateDeviceId();

  const name = str(fd, "name");
  const repoInput = str(fd, "repo");
  const githubUser = str(fd, "githubUser").replace(/^@/, "");
  const tagline = str(fd, "tagline");
  const demoRaw = str(fd, "demoUrl");
  const deployRaw = str(fd, "deployUrl");
  const demoUrl = demoRaw ? httpUrl(demoRaw) : undefined;
  const deployUrl = deployRaw ? httpUrl(deployRaw) : undefined;
  const products = fd
    .getAll("products")
    .map(String)
    .filter((p) => (site.products as readonly string[]).includes(p));

  const errors: SubmitState["errors"] = {};
  if (name.length < 2) errors.name = "Ponle un nombre a tu proyecto.";
  if (name.length > 60) errors.name = "Máximo 60 caracteres.";
  const parsed = parseRepo(repoInput);
  if (!parsed) errors.repo = "Pega el link del repo, ej. github.com/usuario/proyecto";
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(githubUser)) errors.githubUser = "Usuario de GitHub no válido.";
  if (tagline.length < 10) errors.tagline = "Cuéntanos en una frase qué hace (mín. 10 caracteres).";
  if (tagline.length > 200) errors.tagline = "Máximo 200 caracteres.";
  if (demoUrl === null) errors.demoUrl = "Pega un link válido, ej. https://youtu.be/…";
  if (deployUrl === null) errors.deployUrl = "Pega un link válido, ej. https://mi-proyecto.vercel.app";
  if (products.length === 0) errors.products = "Elige al menos un producto de ElevenLabs.";
  if (Object.keys(errors).length) return { status: "error", errors };

  const [repoRes, userOk] = await Promise.all([fetchRepo(parsed!.owner, parsed!.repo), githubUserExists(githubUser)]);
  if (!repoRes.ok) {
    return repoRes.reason === "not_found"
      ? { status: "error", errors: { repo: "No encontramos ese repo. ¿Es público?" } }
      : { status: "error", message: "No pudimos contactar a GitHub. Intenta de nuevo en un momento." };
  }
  if (userOk === false) return { status: "error", errors: { githubUser: "Ese usuario no existe en GitHub." } };

  const repo = repoRes.repo;
  const requireApproval = process.env.REQUIRE_APPROVAL === "true";

  const result = await insertProject({
    name,
    tagline,
    repoUrl: repo.url,
    owner: repo.owner,
    repo: repo.repo,
    githubUser,
    demoUrl: demoUrl || undefined,
    deployUrl: deployUrl || undefined,
    products,
    repoDescription: repo.description,
    stars: repo.stars,
    language: repo.language,
    status: requireApproval ? "pending" : "published",
  }, { deviceId, maxPerUser: L.maxProjectsPerUser, maxPerDevice: L.maxProjectsPerDevice });

  if (result === "duplicate") {
    return { status: "error", errors: { repo: "Este repo ya está en el showcase 🙌" } };
  }
  if (result === "user_limit") {
    return {
      status: "error",
      errors: { githubUser: `@${githubUser} ya tiene ${L.maxProjectsPerUser} proyectos en el showcase, que es el máximo por persona.` },
    };
  }
  if (result === "device_limit") {
    return {
      status: "error",
      message: `Ya subiste ${L.maxProjectsPerDevice} proyectos desde este navegador, que es el máximo por persona.`,
    };
  }

  revalidatePath("/");
  return { status: "success", pending: requireApproval };
}
