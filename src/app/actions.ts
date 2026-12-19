"use server";

import { revalidatePath } from "next/cache";
import { site } from "@/config/site";
import { fetchRepo, githubUserExists, parseRepo } from "@/lib/github";
import { getClientIp, getOrCreateDeviceId, hashKey } from "@/lib/client-id";
import { insertProject, createAudioUploadUrl, rateLimit } from "@/lib/store";
import { parseAgentId } from "@/lib/elevenlabs";
import { agentExists } from "@/lib/elevenlabs-server";
import type { ProjectKind } from "@/lib/types";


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

/** Clave para detectar el mismo link dos veces (sin www, sin / final, sin query). */
function linkKey(url: string) {
  const u = new URL(url);
  return `link:${u.hostname.replace(/^www\./, "").toLowerCase()}${u.pathname.replace(/\/+$/, "").toLowerCase()}`;
}

const KINDS: readonly ProjectKind[] = ["code", "elevenlabs", "nocode"];

export type SubmitField =
  | "kind"
  | "name"
  | "repo"
  | "authorName"
  | "githubUser"
  | "xUser"
  | "tagline"
  | "agent"
  | "audio"
  | "demoUrl"
  | "deployUrl"
  | "products"
  | "proof";

export interface SubmitState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Partial<Record<SubmitField, string>>;
  pending?: boolean; // quedó en revisión
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const handle = (fd: FormData, k: string) => str(fd, k).replace(/^@/, "");

const GITHUB_USER = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const X_USER = /^[a-z\d_]{1,15}$/i;
/** Formato de los ids de Convex storage */
const STORAGE_ID = /^[a-z\d]{20,64}$/;

/**
 * Paso previo a subir un audio: devuelve una URL de un solo uso de Convex
 * storage. El navegador sube el archivo directo ahí (no pasa por Vercel, que
 * limita el tamaño del body), y el id resultante viaja en el formulario.
 */
export async function requestAudioUpload(): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const L = site.limits;
  const deviceId = await getOrCreateDeviceId();
  const [byIp, byDevice] = await Promise.all([
    rateLimit(`upload:ip:${hashKey(await getClientIp())}`, L.submitAttemptsPerIp, L.submitWindowMinutes),
    rateLimit(`upload:dev:${hashKey(deviceId)}`, L.audioUploadsPerDevice, L.submitWindowMinutes),
  ]);
  if (!byIp.ok || !byDevice.ok) {
    return { ok: false, message: "Subiste demasiados audios seguidos. Espera unos minutos e intenta de nuevo." };
  }
  try {
    return { ok: true, url: await createAudioUploadUrl() };
  } catch {
    return { ok: false, message: "No pudimos preparar la subida. Intenta de nuevo en un momento." };
  }
}

export async function submitProject(_prev: SubmitState, fd: FormData): Promise<SubmitState> {
  if (str(fd, "website")) return { status: "success" }; // honeypot: bots

  const L = site.limits;
  const ipKey = `submit:ip:${hashKey(await getClientIp())}`;
  const rl = await rateLimit(ipKey, L.submitAttemptsPerIp, L.submitWindowMinutes);
  if (!rl.ok) {
    return { status: "error", message: "Hay demasiados envíos desde esta red ahora mismo. Espera unos minutos e intenta de nuevo." };
  }
  const deviceId = await getOrCreateDeviceId();

  const kind = str(fd, "kind") as ProjectKind;
  const isCode = kind === "code";
  const name = str(fd, "name");
  const repoInput = isCode ? str(fd, "repo") : "";
  const authorName = str(fd, "authorName");
  let githubUser = handle(fd, "githubUser");
  const xUser = handle(fd, "xUser");
  const tagline = str(fd, "tagline");
  const agentRaw = str(fd, "agent");
  const agentId = agentRaw ? parseAgentId(agentRaw) : undefined;
  // Checkbox: solo llega si está marcado. Sin agente no aplica.
  const agentLive = agentId ? fd.get("agentLive") === "on" : undefined;
  const audioRaw = str(fd, "audioStorageId");
  const demoRaw = str(fd, "demoUrl");
  const deployRaw = str(fd, "deployUrl");
  const demoUrl = demoRaw ? httpUrl(demoRaw) : undefined;
  const deployUrl = deployRaw ? httpUrl(deployRaw) : undefined;
  const products = fd
    .getAll("products")
    .map(String)
    .filter((p) => (site.products as readonly string[]).includes(p));

  const errors: SubmitState["errors"] = {};
  if (!KINDS.includes(kind)) errors.kind = "Elige dónde construiste tu proyecto.";
  if (name.length < 2) errors.name = "Ponle un nombre a tu proyecto.";
  if (name.length > 60) errors.name = "Máximo 60 caracteres.";

  const parsed = isCode ? parseRepo(repoInput) : null;
  if (isCode && !parsed) errors.repo = "Pega el link del repo, ej. github.com/usuario/proyecto";
  // Con repo, el usuario de GitHub es el del dueño si no lo escribieron
  if (isCode && !githubUser && parsed) githubUser = parsed.owner;

  if (authorName.length > 60) errors.authorName = "Máximo 60 caracteres.";
  if (!isCode && authorName.length < 2) errors.authorName = "¿Cómo te llamas? Así aparecerá en tu tarjeta.";
  if (githubUser && !GITHUB_USER.test(githubUser)) errors.githubUser = "Usuario de GitHub no válido.";
  if (isCode && !githubUser) errors.githubUser = "Escribe tu usuario de GitHub.";
  if (xUser && !X_USER.test(xUser)) errors.xUser = "Usuario de X no válido.";

  if (tagline.length < 10) errors.tagline = "Cuéntanos en una frase qué hace (mín. 10 caracteres).";
  if (tagline.length > 200) errors.tagline = "Máximo 200 caracteres.";
  if (agentRaw && !agentId) errors.agent = "Pega el link público del agente o su ID (empieza con agent_).";
  if (audioRaw && !STORAGE_ID.test(audioRaw)) errors.audio = "El audio no se subió bien. Vuelve a elegir el archivo.";
  if (demoUrl === null) errors.demoUrl = "Pega un link válido, ej. https://youtu.be/…";
  if (deployUrl === null) errors.deployUrl = "Pega un link válido, ej. https://mi-proyecto.vercel.app";
  if (products.length === 0) errors.products = "Elige al menos un producto de ElevenLabs.";

  // Sin repo hace falta al menos una forma de verlo o probarlo
  if (!isCode && !agentId && !audioRaw && !demoRaw && !deployRaw) {
    errors.proof =
      kind === "nocode"
        ? "Agrega el link de tu proyecto, un agente, un audio o un video para que la gente lo pueda ver."
        : "Agrega tu agente, un audio o un video para que la gente vea lo que hiciste.";
  }
  if (Object.keys(errors).length) return { status: "error", errors };

  const [repoRes, ghOk, agentOk] = await Promise.all([
    parsed ? fetchRepo(parsed.owner, parsed.repo) : Promise.resolve(null),
    githubUser ? githubUserExists(githubUser) : Promise.resolve(null),
    agentId ? agentExists(agentId) : Promise.resolve(null),
  ]);
  if (repoRes && !repoRes.ok) {
    return repoRes.reason === "not_found"
      ? { status: "error", errors: { repo: "No encontramos ese repo. ¿Es público?" } }
      : { status: "error", message: "No pudimos contactar a GitHub. Intenta de nuevo en un momento." };
  }
  if (ghOk === false) return { status: "error", errors: { githubUser: "Ese usuario no existe en GitHub." } };
  if (agentOk === false) {
    return { status: "error", errors: { agent: "No encontramos ese agente. Revisa el link y que el agente sea público." } };
  }

  const repo = repoRes?.repo;
  const requireApproval = process.env.REQUIRE_APPROVAL === "true";

  let result: Awaited<ReturnType<typeof insertProject>>;
  try {
    result = await insertProject(
      {
        name,
        tagline,
        kind,
        repoUrl: repo?.url,
        owner: repo?.owner,
        repo: repo?.repo,
        authorName: authorName || undefined,
        githubUser: githubUser || undefined,
        xUser: xUser || undefined,
        agentId: agentId || undefined,
        agentLive,
        audioStorageId: audioRaw || undefined,
        demoUrl: demoUrl || undefined,
        deployUrl: deployUrl || undefined,
        // En no-code el link es la prueba principal: no se repite
        linkKey: kind === "nocode" && deployUrl ? linkKey(deployUrl) : undefined,
        products,
        repoDescription: repo?.description,
        stars: repo?.stars,
        language: repo?.language,
        status: requireApproval ? "pending" : "published",
      },
      {
        deviceId,
        maxPerUser: L.maxProjectsPerUser,
        maxPerDevice: L.maxProjectsPerDevice,
        maxAudioBytes: L.audioMaxMB * 1024 * 1024,
      },
    );
  } catch {
    return { status: "error", message: "No pudimos guardar tu proyecto. Intenta de nuevo en un momento." };
  }

  if (result === "duplicate") {
    const what = repo ? "Este repo" : agentId ? "Este agente" : "Este proyecto";
    return { status: "error", message: `${what} ya está en el showcase 🙌` };
  }
  if (result === "bad_audio") {
    return {
      status: "error",
      errors: { audio: `El archivo tiene que ser un audio de máximo ${L.audioMaxMB} MB. Vuelve a elegirlo.` },
    };
  }
  if (result === "user_limit") {
    const who = githubUser ? `@${githubUser}` : `@${xUser}`;
    return {
      status: "error",
      message: `${who} ya tiene ${L.maxProjectsPerUser} proyectos en el showcase, que es el máximo por persona.`,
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
