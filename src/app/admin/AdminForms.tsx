"use client";

import { useActionState, useState, useTransition } from "react";
import { addNewsAction, loginAction, syncAction, type ActionState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {} as ActionState);
  return (
    <form action={action} className="panel">
      <h2>Admin del showcase</h2>
      {state.message && <div className="alert">{state.message}</div>}
      <div className="field">
        <label className="label" htmlFor="password">
          Contraseña
        </label>
        <input id="password" name="password" type="password" className="input" autoFocus required />
      </div>
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

export function AddNewsForm() {
  const [state, action, pending] = useActionState(addNewsAction, {} as ActionState);
  const [manual, setManual] = useState(false);

  return (
    <form action={action} className="panel" key={state.ok ? state.message : undefined}>
      <h2>Agregar novedad</h2>
      <p className="muted" style={{ fontSize: "0.875rem" }}>
        Pega el link de un post de X o un video de YouTube: el título, texto y preview se sacan solos. Para Discord, abre
        “escribir a mano”.
      </p>
      {state.message && <div className={`alert ${state.ok ? "alert-ok" : ""}`}>{state.message}</div>}
      <div className="field">
        <label className="label" htmlFor="url">
          Link
        </label>
        <input id="url" name="url" className="input" placeholder="https://x.com/elevenlabs/status/…" required />
      </div>

      <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => setManual((m) => !m)}>
        {manual ? "− Ocultar campos manuales" : "+ Escribir a mano (Discord, o para corregir el título)"}
      </button>

      {manual && (
        <>
          <div className="field">
            <label className="label" htmlFor="source">
              Fuente
            </label>
            <select id="source" name="source" className="select" defaultValue="">
              <option value="">Detectar automáticamente</option>
              <option value="discord">Discord</option>
              <option value="x">X</option>
              <option value="youtube">YouTube</option>
              <option value="blog">Blog</option>
              <option value="link">Otro link</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="title">
              Título
            </label>
            <input id="title" name="title" className="input" placeholder="Ej. Nuevo: Eleven Lipsync" />
          </div>
          <div className="field">
            <label className="label" htmlFor="body">
              Texto <small>(si pegas un link de YouTube aquí, se usa como video)</small>
            </label>
            <textarea id="body" name="body" className="textarea" />
          </div>
          <div className="field">
            <label className="label" htmlFor="image">
              Imagen <small>URL, opcional</small>
            </label>
            <input id="image" name="image" className="input" placeholder="https://…" />
          </div>
        </>
      )}

      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Leyendo link…" : "Agregar"}
      </button>
    </form>
  );
}

export function SyncButtons({ discord, x }: { discord: boolean; x: boolean }) {
  const [msg, setMsg] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  const run = (kind: "discord" | "x" | "feeds") => start(async () => setMsg(await syncAction(kind)));

  return (
    <div className="panel">
      <h2>Sincronizar</h2>
      <p className="muted" style={{ fontSize: "0.875rem" }}>
        YouTube, changelog y blog se leen solos. Discord y X se activan con sus tokens (ver README).
      </p>
      {msg?.message && <div className={`alert ${msg.ok ? "alert-ok" : ""}`}>{msg.message}</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button className="btn btn-secondary" disabled={pending} onClick={() => run("feeds")}>
          Recargar YouTube / changelog / blog
        </button>
        <button className="btn btn-secondary" disabled={pending || !discord} onClick={() => run("discord")}>
          Sincronizar Discord {!discord && "· sin configurar"}
        </button>
        <button className="btn btn-secondary" disabled={pending || !x} onClick={() => run("x")}>
          Sincronizar X {!x && "· sin configurar"}
        </button>
      </div>
    </div>
  );
}
