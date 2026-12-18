"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitProject, type SubmitState } from "@/app/actions";
import { Orb } from "@/components/brand";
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
  const [values, setValues] = useState({ name: "", repo: "", githubUser: "", tagline: "", demoUrl: "" });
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

  if (state.status === "success") {
    return (
      <div className="form-card success-card">
        <div className="orb-small">
          <Orb wave />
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
      </div>
    );
  }

  const err = state.errors ?? {};

  return (
    <form action={action} className="form-card" noValidate>
      {state.message && <div className="alert">{state.message}</div>}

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
        {repo && (
          <div className="repo-preview">
            <img src={`https://opengraph.githubassets.com/1/${repo.owner}/${repo.repo}`} alt="" />
            <div>
              <strong>
                {repo.owner}/{repo.repo}
              </strong>
              <div className="hint">Así se verá la preview de tu repo.</div>
            </div>
          </div>
        )}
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
                onChange={(e) =>
                  setSelected((s) => (e.target.checked ? [...s, p] : s.filter((x) => x !== p)))
                }
              />
              {p}
            </label>
          ))}
        </div>
        {err.products && <span className="error">{err.products}</span>}
      </fieldset>

      <div className="field">
        <label className="label" htmlFor="demoUrl">
          Demo <small>opcional</small>
        </label>
        <input
          id="demoUrl"
          name="demoUrl"
          className="input"
          type="url"
          placeholder="https://youtu.be/… o https://mi-demo.vercel.app"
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

      <button className="btn btn-primary" type="submit" disabled={pending} style={{ height: 52 }}>
        {pending ? "Verificando repo…" : "Publicar en el showcase"}
        {!pending && <ArrowRight />}
      </button>
    </form>
  );
}
