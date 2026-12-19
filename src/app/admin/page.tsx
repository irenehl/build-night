import type { Metadata } from "next";
import { SourceBadge } from "@/components/brand";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { getAutoItems } from "@/lib/feeds";
import { discordConfigured, xConfigured } from "@/lib/social-sync";
import { agentTalkUrl } from "@/lib/elevenlabs";
import { listHidden, listNews, listProjects } from "@/lib/store";
import { shortDate } from "@/lib/text";
import {
  deleteNewsAction,
  deleteProjectAction,
  logoutAction,
  setProjectStatusAction,
  toggleHiddenAction,
} from "./actions";
import { AddNewsForm, LoginForm, SyncButtons } from "./AdminForms";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!adminConfigured()) {
    return (
      <div className="container admin">
        <div className="panel">
          <h2>Admin desactivado</h2>
          <p className="muted">
            Define <code>ADMIN_PASSWORD</code> en <code>.env.local</code> (o en las variables del hosting) y reinicia el servidor.
          </p>
        </div>
      </div>
    );
  }

  if (!(await isAdmin())) {
    return (
      <div className="container admin" style={{ maxWidth: 440 }}>
        <LoginForm />
      </div>
    );
  }

  const [projects, stored, hidden, auto] = await Promise.all([
    listProjects(),
    listNews(),
    listHidden(),
    getAutoItems(),
  ]);
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
  const pendingCount = projects.filter((p) => p.status === "pending").length;

  return (
    <div className="container admin">
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <span className="mono muted">Admin</span>
          <h1 className="h2">Panel del evento</h1>
          <p>
            {projects.length} proyectos{pendingCount ? ` · ${pendingCount} por revisar` : ""} · {stored.length} novedades manuales ·{" "}
            {auto.length} de feeds automáticos
          </p>
          <p style={{ fontSize: "0.8125rem" }}>
            Base de datos:{" "}
            <strong style={{ color: "var(--fg)" }}>
              Convex {/127\.0\.0\.1|localhost/.test(convexUrl) ? "(local)" : "(cloud)"}
            </strong>
          </p>
        </div>
        <form action={logoutAction}>
          <button className="btn btn-ghost btn-sm">Cerrar sesión</button>
        </form>
      </div>

      <div className="admin-grid">
        <AddNewsForm />
        <SyncButtons discord={discordConfigured()} x={xConfigured()} />
      </div>

      <section className="panel">
        <h2>Proyectos</h2>
        {projects.length === 0 ? (
          <p className="muted">Todavía no hay envíos.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Proyecto</th>
                  <th>Autor</th>
                  <th>Estado</th>
                  <th>Enviado</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id} className={p.status === "hidden" ? "is-hidden-row" : ""}>
                    <td className="title-cell">
                      <a
                        href={p.repoUrl ?? p.deployUrl ?? (p.agentId ? agentTalkUrl(p.agentId) : undefined) ?? p.demoUrl ?? p.audioUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <strong>{p.name}</strong>
                      </a>
                      <div className="hint" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                        {p.tagline}
                      </div>
                      <div className="hint admin-proofs">
                        <span>{{ code: "Código", elevenlabs: "ElevenLabs", nocode: "No-code" }[p.kind]}</span>
                        {p.agentId && (
                          <a href={agentTalkUrl(p.agentId)} target="_blank" rel="noreferrer">
                            Agente{p.agentLive === false ? " (sin prueba en vivo)" : ""}
                          </a>
                        )}
                        {p.audioUrl && (
                          <a href={p.audioUrl} target="_blank" rel="noreferrer">
                            Audio
                          </a>
                        )}
                        {p.deployUrl && (
                          <a href={p.deployUrl} target="_blank" rel="noreferrer">
                            Link
                          </a>
                        )}
                        {p.demoUrl && (
                          <a href={p.demoUrl} target="_blank" rel="noreferrer">
                            Video
                          </a>
                        )}
                      </div>
                    </td>
                    <td>
                      {p.authorName && <div>{p.authorName}</div>}
                      {p.githubUser && <div className="hint">@{p.githubUser} (GitHub)</div>}
                      {p.xUser && <div className="hint">@{p.xUser} (X)</div>}
                    </td>
                    <td>
                      <span className={`status status-${p.status}`}>
                        {{ published: "Publicado", pending: "Pendiente", hidden: "Oculto" }[p.status]}
                      </span>
                    </td>
                    <td>{shortDate(p.createdAt)}</td>
                    <td className="actions">
                      {p.status !== "published" && (
                        <form className="inline-form" action={setProjectStatusAction.bind(null, p.id, "published")}>
                          <button className="btn btn-secondary btn-xs">Publicar</button>
                        </form>
                      )}
                      {p.status !== "hidden" && (
                        <form className="inline-form" action={setProjectStatusAction.bind(null, p.id, "hidden")}>
                          <button className="btn btn-ghost btn-xs">Ocultar</button>
                        </form>
                      )}
                      <form className="inline-form" action={deleteProjectAction.bind(null, p.id)}>
                        <button className="btn btn-ghost btn-xs btn-danger">Borrar</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Novedades agregadas (X, Discord, manuales)</h2>
        {stored.length === 0 ? (
          <p className="muted">Pega un link de X arriba para agregar la primera.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {stored.map((n) => (
                  <tr key={n.id} className={hidden.has(n.id) ? "is-hidden-row" : ""}>
                    <td style={{ width: 1 }}>
                      <SourceBadge source={n.source} />
                    </td>
                    <td className="title-cell">
                      <a href={n.url} target="_blank" rel="noreferrer">
                        {n.title}
                      </a>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{shortDate(n.publishedAt)}</td>
                    <td className="actions">
                      <form className="inline-form" action={toggleHiddenAction.bind(null, n.id)}>
                        <button className="btn btn-ghost btn-xs">{hidden.has(n.id) ? "Mostrar" : "Ocultar"}</button>
                      </form>
                      <form className="inline-form" action={deleteNewsAction.bind(null, n.id)}>
                        <button className="btn btn-ghost btn-xs btn-danger">Borrar</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Feeds automáticos (YouTube, changelog, blog)</h2>
        <p className="muted">Se actualizan solos cada pocos minutos. Oculta lo que no quieras mostrar en el evento.</p>
        <div className="table-wrap">
          <table className="table">
            <tbody>
              {auto.slice(0, 60).map((n) => (
                <tr key={n.id} className={hidden.has(n.id) ? "is-hidden-row" : ""}>
                  <td style={{ width: 1 }}>
                    <SourceBadge source={n.source} />
                  </td>
                  <td className="title-cell">
                    <a href={n.url} target="_blank" rel="noreferrer">
                      {n.title}
                    </a>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>{shortDate(n.publishedAt)}</td>
                  <td className="actions">
                    <form className="inline-form" action={toggleHiddenAction.bind(null, n.id)}>
                      <button className="btn btn-ghost btn-xs">{hidden.has(n.id) ? "Mostrar" : "Ocultar"}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
