"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useEffect, useRef, useState } from "react";
import { requestAudioUpload, submitProject, type SubmitState } from "@/app/actions";
import { KIND_LABEL, ProjectCard } from "@/components/Showcase";
import { OrbGL } from "@/components/fx/OrbGL";
import { burst } from "@/components/fx/confetti";
import { EASE } from "@/components/fx/motion";
import { ArrowRight, UploadIcon } from "@/components/icons";
import { parseAgentId } from "@/lib/elevenlabs";
import type { ProjectKind } from "@/lib/types";

function parseRepo(input: string) {
  const m = input
    .trim()
    .replace(/\.git$/, "")
    .match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/i);
  return m ? { owner: m[1], repo: m[2] } : null;
}

const KINDS: { value: ProjectKind; title: string; text: string }[] = [
  { value: "code", title: "Con código", text: "Tengo un repo en GitHub" },
  { value: "elevenlabs", title: "Directo en ElevenLabs", text: "Agents, Studio, Music, Dubbing… sin exportar nada" },
  { value: "nocode", title: "Otra herramienta no-code", text: "Lovable, n8n, Make, Zapier, v0…" },
];

/** Tipos de audio aceptados cuando el navegador no da el MIME (pasa con .m4a, .flac…). */
const AUDIO_EXT: Record<string, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  webm: "audio/webm",
  flac: "audio/flac",
};

function audioType(file: File): string | null {
  if (file.type.startsWith("audio/")) return file.type;
  return AUDIO_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

type Audio =
  | { state: "idle" }
  | { state: "uploading"; name: string }
  | { state: "ready"; name: string; storageId: string; previewUrl: string }
  | { state: "error"; message: string };

const initial: SubmitState = { status: "idle" };

export function SubmitForm({ products, audioMaxMB }: { products: readonly string[]; audioMaxMB: number }) {
  const [state, action, pending] = useActionState(submitProject, initial);
  const [kind, setKind] = useState<ProjectKind>("code");
  const [values, setValues] = useState({
    name: "",
    repo: "",
    authorName: "",
    githubUser: "",
    xUser: "",
    tagline: "",
    agent: "",
    demoUrl: "",
    deployUrl: "",
  });
  const [agentLive, setAgentLive] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [userTouched, setUserTouched] = useState(false);
  const [audio, setAudio] = useState<Audio>({ state: "idle" });
  const fileRef = useRef<HTMLInputElement>(null);

  const isCode = kind === "code";
  const repo = isCode ? parseRepo(values.repo) : null;
  const agentId = parseAgentId(values.agent);
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    setValues((s) => {
      const next = { ...s, [k]: v };
      // Autocompleta el usuario con el dueño del repo, si no lo tocaron
      if (k === "repo" && !userTouched) next.githubUser = parseRepo(v)?.owner ?? s.githubUser;
      return next;
    });
  };

  // Libera la URL local del audio al cambiarlo o salir
  const previewUrl = audio.state === "ready" ? audio.previewUrl : null;
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl]);

  async function onAudio(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;
    const type = audioType(file);
    if (!type) return setAudio({ state: "error", message: "Ese archivo no es un audio (usa mp3, wav, m4a, ogg…)." });
    if (file.size > audioMaxMB * 1024 * 1024) {
      return setAudio({ state: "error", message: `El audio pesa más de ${audioMaxMB} MB. Recórtalo o expórtalo en mp3.` });
    }
    setAudio({ state: "uploading", name: file.name });
    try {
      const up = await requestAudioUpload();
      if (!up.ok) return setAudio({ state: "error", message: up.message });
      const res = await fetch(up.url, { method: "POST", headers: { "Content-Type": type }, body: file });
      if (!res.ok) throw new Error(String(res.status));
      const { storageId } = (await res.json()) as { storageId: string };
      setAudio({ state: "ready", name: file.name, storageId, previewUrl: URL.createObjectURL(file) });
    } catch {
      setAudio({ state: "error", message: "No se pudo subir el audio. Revisa tu conexión e intenta de nuevo." });
    }
  }

  const done = state.status === "success";
  const successRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!done) return;
    const r = successRef.current?.getBoundingClientRect();
    burst(r ? { x: r.left + r.width / 2, y: r.top + 90 } : undefined);
  }, [done]);

  const hasProof = !!agentId || audio.state === "ready" || !!values.demoUrl.trim() || !!values.deployUrl.trim();
  const checks = isCode
    ? [!!repo, !!values.name.trim(), !!values.githubUser.trim(), values.tagline.trim().length >= 10, selected.length > 0]
    : [
        !!values.name.trim(),
        values.authorName.trim().length >= 2,
        values.tagline.trim().length >= 10,
        selected.length > 0,
        hasProof,
      ];
  const progress = checks.filter(Boolean).length / checks.length;

  if (state.status === "success") {
    return (
      <motion.div
        ref={successRef}
        className="form-card success-card"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <div className="orb-small">
          <OrbGL />
        </div>
        <h2 className="h2" style={{ fontSize: "2rem" }}>
          {state.pending ? "¡Recibido!" : "¡Ya estás en el showcase!"}
        </h2>
        <p className="muted" style={{ margin: 0, maxWidth: "40ch" }}>
          {state.pending
            ? "El equipo revisará tu proyecto y aparecerá en el showcase en cuanto se apruebe."
            : "Tu proyecto ya aparece en el showcase. Compártelo con el resto de la comunidad."}
        </p>
        <Link href="/#showcase" className="btn btn-primary">
          Ver el showcase <ArrowRight />
        </Link>
      </motion.div>
    );
  }

  const err = state.errors ?? {};
  const uploading = audio.state === "uploading";

  // ---- Campos para mostrar el proyecto; el orden cambia según dónde se construyó ----
  const agentField = (
    <div className="field" key="agent">
      <label className="label" htmlFor="agent">
        Agente de ElevenLabs <small>opcional</small>
      </label>
      <input
        id="agent"
        name="agent"
        className="input"
        autoComplete="off"
        placeholder="https://elevenlabs.io/app/talk-to?agent_id=agent_…"
        value={values.agent}
        onChange={set("agent")}
        aria-invalid={!!err.agent}
      />
      {err.agent ? (
        <span className="error">{err.agent}</span>
      ) : values.agent.trim() && !agentId ? (
        <span className="error">No reconocemos ese link. Pega el link público del agente o su ID (agent_…).</span>
      ) : (
        <span className="hint">
          Pega el link para compartir de tu agente o su Agent ID. Tiene que ser público (sin autenticación) para que la
          gente pueda hablar con él.
        </span>
      )}
      {agentId && (
        <label className="toggle">
          <input type="checkbox" name="agentLive" checked={agentLive} onChange={(e) => setAgentLive(e.target.checked)} />
          <span>
            <strong>Dejar que la gente hable con mi agente desde el showcase</strong>
            <span className="hint">Cada conversación gasta créditos de tu cuenta de ElevenLabs.</span>
          </span>
        </label>
      )}
    </div>
  );

  const audioField = (
    <div className="field" key="audio">
      <span className="label" id="audio-label">
        Audio de demo <small>opcional · máx. {audioMaxMB} MB</small>
      </span>
      <input type="hidden" name="audioStorageId" value={audio.state === "ready" ? audio.storageId : ""} />
      <input ref={fileRef} type="file" accept="audio/*" onChange={onAudio} hidden aria-labelledby="audio-label" />
      {audio.state === "ready" ? (
        <div className="audio-ready">
          <audio controls src={audio.previewUrl} aria-label={audio.name} />
          <div className="audio-ready-row">
            <span className="hint">✓ {audio.name}</span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => setAudio({ state: "idle" })}>
              Quitar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="dropzone"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          aria-describedby="audio-hint"
        >
          {uploading ? (
            <>
              <span className="spinner" aria-hidden /> Subiendo {audio.name}…
            </>
          ) : (
            <>
              <UploadIcon /> Elegir audio
            </>
          )}
        </button>
      )}
      {audio.state === "error" || err.audio ? (
        <span className="error" id="audio-hint">
          {audio.state === "error" ? audio.message : err.audio}
        </span>
      ) : (
        <span className="hint" id="audio-hint">
          Un fragmento de lo que generaste en Studio, Music, Dubbing, Voice Design… Se escucha directo en tu tarjeta.
        </span>
      )}
    </div>
  );

  const deployField = (
    <div className="field" key="deploy">
      <label className="label" htmlFor="deployUrl">
        {kind === "nocode" ? "Link del proyecto" : "Link del deploy"} <small>opcional</small>
      </label>
      <input
        id="deployUrl"
        name="deployUrl"
        className="input"
        type="url"
        inputMode="url"
        autoComplete="off"
        placeholder={kind === "nocode" ? "https://mi-proyecto.lovable.app" : "https://mi-proyecto.vercel.app"}
        value={values.deployUrl}
        onChange={set("deployUrl")}
        aria-invalid={!!err.deployUrl}
      />
      {err.deployUrl ? (
        <span className="error">{err.deployUrl}</span>
      ) : (
        <span className="hint">
          {kind === "nocode"
            ? "Donde la gente puede abrir o probar tu proyecto (la app publicada, un formulario, una página…)."
            : "Donde la gente puede probar tu proyecto en vivo (Vercel, Netlify, Replit, etc.)."}
        </span>
      )}
    </div>
  );

  const videoField = (
    <div className="field" key="video">
      <label className="label" htmlFor="demoUrl">
        Video demo <small>opcional</small>
      </label>
      <input
        id="demoUrl"
        name="demoUrl"
        className="input"
        type="url"
        placeholder="https://youtu.be/…"
        value={values.demoUrl}
        onChange={set("demoUrl")}
        aria-invalid={!!err.demoUrl}
      />
      {err.demoUrl ? (
        <span className="error">{err.demoUrl}</span>
      ) : (
        <span className="hint">Si es un video de YouTube, se reproduce directo desde la tarjeta.</span>
      )}
    </div>
  );

  const showFields =
    kind === "elevenlabs"
      ? [agentField, audioField, videoField, deployField]
      : kind === "nocode"
        ? [deployField, agentField, videoField, audioField]
        : [deployField, videoField, agentField, audioField];

  return (
    <div className="submit-layout">
      <form action={action} className="form-card" noValidate>
        <div className="form-progress" aria-hidden>
          <motion.span animate={{ scaleX: progress }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
        <div className="form-progress-label mono">
          {progress === 1 ? "Listo para publicar" : `${Math.round(progress * 100)}% completo`}
        </div>
        <AnimatePresence>
          {state.message && (
            <motion.div
              className="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto", x: [0, -8, 8, -5, 5, 0] }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.45 }}
            >
              {state.message}
            </motion.div>
          )}
        </AnimatePresence>

        {/* honeypot anti-bots */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" style={{ display: "none" }} aria-hidden />

        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 8 }}>
            ¿Dónde lo construiste?
          </legend>
          <div className="kind-picker">
            {KINDS.map((k) => (
              <label key={k.value} className="kind-option">
                <input
                  type="radio"
                  name="kind"
                  value={k.value}
                  checked={kind === k.value}
                  onChange={() => setKind(k.value)}
                />
                <strong>{k.title}</strong>
                <span>{k.text}</span>
              </label>
            ))}
          </div>
          {err.kind && <span className="error">{err.kind}</span>}
        </fieldset>

        {isCode && (
          <div className="field">
            <label className="label" htmlFor="repo">
              Repo de GitHub
            </label>
            <input
              id="repo"
              name="repo"
              className="input"
              placeholder="https://github.com/usuario/mi-proyecto"
              value={values.repo}
              onChange={set("repo")}
              aria-invalid={!!err.repo}
              autoComplete="off"
              required
            />
            {err.repo ? <span className="error">{err.repo}</span> : <span className="hint">Tiene que ser público.</span>}
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="name">
              Nombre del proyecto
            </label>
            <input
              id="name"
              name="name"
              className="input"
              placeholder="VoiceBuddy"
              maxLength={60}
              value={values.name}
              onChange={set("name")}
              aria-invalid={!!err.name}
              required
            />
            {err.name && <span className="error">{err.name}</span>}
          </div>
          <div className="field">
            <label className="label" htmlFor="authorName">
              Tu nombre {isCode && <small>opcional</small>}
            </label>
            <input
              id="authorName"
              name="authorName"
              className="input"
              placeholder="Ana López"
              maxLength={60}
              autoComplete="name"
              value={values.authorName}
              onChange={set("authorName")}
              aria-invalid={!!err.authorName}
              required={!isCode}
            />
            {err.authorName && <span className="error">{err.authorName}</span>}
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="githubUser">
              Usuario de GitHub {!isCode && <small>opcional</small>}
            </label>
            <div className="input-prefix">
              <span>@</span>
              <input
                id="githubUser"
                name="githubUser"
                className="input"
                placeholder="usuario"
                value={values.githubUser}
                onChange={(e) => {
                  setUserTouched(true);
                  set("githubUser")(e);
                }}
                aria-invalid={!!err.githubUser}
                autoComplete="off"
                required={isCode}
              />
            </div>
            {err.githubUser && <span className="error">{err.githubUser}</span>}
          </div>
          <div className="field">
            <label className="label" htmlFor="xUser">
              Usuario de X <small>opcional</small>
            </label>
            <div className="input-prefix">
              <span>@</span>
              <input
                id="xUser"
                name="xUser"
                className="input"
                placeholder="usuario"
                value={values.xUser}
                onChange={set("xUser")}
                aria-invalid={!!err.xUser}
                autoComplete="off"
              />
            </div>
            {err.xUser && <span className="error">{err.xUser}</span>}
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="tagline">
            ¿Qué hace? <small>{values.tagline.length}/200</small>
          </label>
          <textarea
            id="tagline"
            name="tagline"
            className="textarea"
            placeholder="Un agente de voz que te ayuda a practicar entrevistas en inglés con feedback en tiempo real."
            maxLength={200}
            value={values.tagline}
            onChange={set("tagline")}
            aria-invalid={!!err.tagline}
            required
          />
          {err.tagline && <span className="error">{err.tagline}</span>}
        </div>

        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 8 }}>
            Productos de ElevenLabs que usa
          </legend>
          <div className="chips">
            {products.map((p) => (
              <label key={p} className="chip">
                <input
                  type="checkbox"
                  name="products"
                  value={p}
                  checked={selected.includes(p)}
                  onChange={(e) => setSelected((s) => (e.target.checked ? [...s, p] : s.filter((x) => x !== p)))}
                />
                {p}
              </label>
            ))}
          </div>
          {err.products && <span className="error">{err.products}</span>}
        </fieldset>

        <div className="form-section">
          <div className="form-section-head">
            <span className="label">Muéstralo</span>
            <span className="hint">
              {isCode
                ? "Todo es opcional, pero con un deploy, video o agente tu tarjeta luce mucho más."
                : "Agrega al menos una forma de verlo, escucharlo o probarlo."}
            </span>
          </div>
          {err.proof && <span className="error">{err.proof}</span>}
          {showFields}
        </div>

        <button
          className="btn btn-primary btn-submit"
          type="submit"
          disabled={pending || uploading}
          data-ready={progress === 1}
        >
          {pending ? (
            <>
              <span className="spinner" aria-hidden /> {isCode ? "Verificando repo…" : "Publicando…"}
            </>
          ) : uploading ? (
            <>
              <span className="spinner" aria-hidden /> Esperando el audio…
            </>
          ) : (
            <>
              Publicar en el showcase <ArrowRight />
            </>
          )}
        </button>
      </form>

      <aside className="submit-preview" aria-label="Vista previa de tu tarjeta">
        <span className="mono muted">Vista previa en vivo</span>
        <div className="submit-preview-stage">
          <ProjectCard
            preview
            p={{
              name: values.name.trim() || "Tu proyecto",
              tagline: values.tagline.trim() || "Describe en una frase qué hace tu proyecto.",
              kind,
              owner: repo?.owner,
              repo: repo?.repo,
              authorName: values.authorName.trim() || undefined,
              githubUser: values.githubUser.trim().replace(/^@/, "") || undefined,
              xUser: values.xUser.trim().replace(/^@/, "") || undefined,
              agentId: agentId ?? undefined,
              agentLive,
              audioUrl: audio.state === "ready" ? audio.previewUrl : undefined,
              products: selected.length ? selected : ["Producto"],
              demoUrl: values.demoUrl.trim() || undefined,
              deployUrl: values.deployUrl.trim() || undefined,
            }}
          />
        </div>
        <p className="hint">
          Así aparecerá en el showcase, en vivo para todos los asistentes.
          {!isCode && <> Etiqueta: {KIND_LABEL[kind]}.</>}
        </p>
      </aside>
    </div>
  );
}
