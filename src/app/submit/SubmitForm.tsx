"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitProject, type SubmitState } from "@/app/actions";
import { ProjectCard } from "@/components/Showcase";
import { OrbGL } from "@/components/fx/OrbGL";
import { burst } from "@/components/fx/confetti";
import { EASE } from "@/components/fx/motion";
import { ArrowRight } from "@/components/icons";

function parseRepo(input: string) {
  const m = input
    .trim()
    .replace(/\.git$/, "")
    .match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/i);
  return m ? { owner: m[1], repo: m[2] } : null;
}

const initial: SubmitState = { status: "idle" };

export function SubmitForm({ products }: { products: readonly string[] }) {
  const [state, action, pending] = useActionState(submitProject, initial);
  const [values, setValues] = useState({ name: "", repo: "", githubUser: "", tagline: "", demoUrl: "", deployUrl: "" });
  const [selected, setSelected] = useState<string[]>([]);
  const [userTouched, setUserTouched] = useState(false);

  const repo = parseRepo(values.repo);
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    setValues((s) => {
      const next = { ...s, [k]: v };
      // Autocompleta el usuario con el dueño del repo, si no lo tocaron
      if (k === "repo" && !userTouched) next.githubUser = parseRepo(v)?.owner ?? s.githubUser;
      return next;
    });
  };

  const done = state.status === "success";
  const successRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!done) return;
    const r = successRef.current?.getBoundingClientRect();
    burst(r ? { x: r.left + r.width / 2, y: r.top + 90 } : undefined);
  }, [done]);

  const checks = [
    !!repo,
    !!values.name.trim(),
    !!values.githubUser.trim(),
    values.tagline.trim().length >= 10,
    selected.length > 0,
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
            <label className="label" htmlFor="githubUser">
              Tu usuario de GitHub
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
                required
              />
            </div>
            {err.githubUser && <span className="error">{err.githubUser}</span>}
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

        <div className="field">
          <label className="label" htmlFor="deployUrl">
            Link del deploy <small>opcional</small>
          </label>
          <input
            id="deployUrl"
            name="deployUrl"
            className="input"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://mi-proyecto.vercel.app"
            value={values.deployUrl}
            onChange={set("deployUrl")}
            aria-invalid={!!err.deployUrl}
          />
          {err.deployUrl ? (
            <span className="error">{err.deployUrl}</span>
          ) : (
            <span className="hint">Donde la gente puede probar tu proyecto en vivo (Vercel, Netlify, Replit, etc.).</span>
          )}
        </div>

        <div className="field">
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

        <button className="btn btn-primary btn-submit" type="submit" disabled={pending} data-ready={progress === 1}>
          {pending ? (
            <>
              <span className="spinner" aria-hidden /> Verificando repo…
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
              owner: repo?.owner ?? "",
              repo: repo?.repo ?? "",
              repoUrl: "",
              githubUser: values.githubUser.trim(),
              products: selected.length ? selected : ["Producto"],
              demoUrl: values.demoUrl.trim() || undefined,
              deployUrl: values.deployUrl.trim() || undefined,
            }}
          />
        </div>
        <p className="hint">Así aparecerá en el showcase, en vivo para todos los asistentes.</p>
      </aside>
    </div>
  );
}
