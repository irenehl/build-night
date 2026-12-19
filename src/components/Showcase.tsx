"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Project, ProjectKind } from "@/lib/types";
import { youTubeId, ytThumb } from "@/lib/youtube";
import { EASE } from "./fx/motion";
import { FilterChips, GridItem } from "./NewsFeed";
import { AgentDock, type TalkAgent } from "./AgentDock";
import { ArrowRight, ArrowUpRight, GitHubIcon, MicIcon, PlayIcon, SearchIcon, StarIcon } from "./icons";
import { VideoModal, type ModalVideo } from "./VideoModal";

export type CardProject = Pick<Project, "name" | "tagline" | "kind" | "products"> &
  Partial<
    Pick<
      Project,
      | "owner"
      | "repo"
      | "repoUrl"
      | "authorName"
      | "githubUser"
      | "xUser"
      | "agentId"
      | "agentLive"
      | "audioUrl"
      | "demoUrl"
      | "deployUrl"
      | "stars"
      | "language"
    >
  >;

export const KIND_LABEL: Record<ProjectKind, string> = {
  code: "Con código",
  elevenlabs: "Hecho en ElevenLabs",
  nocode: "No-code",
};

/** Quién lo hizo: nombre para mostrar, link y avatar (GitHub si hay; si no, iniciales). */
export function projectAuthor(p: Pick<CardProject, "authorName" | "githubUser" | "xUser">) {
  const label = p.authorName || (p.githubUser ? `@${p.githubUser}` : p.xUser ? `@${p.xUser}` : "");
  const href = p.githubUser ? `https://github.com/${p.githubUser}` : p.xUser ? `https://x.com/${p.xUser}` : undefined;
  const avatar = p.githubUser ? `https://github.com/${p.githubUser}.png?size=64` : undefined;
  const initials =
    (p.authorName || p.xUser || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?";
  return { label, href, avatar, initials };
}

export function Avatar({ p, size }: { p: Pick<CardProject, "authorName" | "githubUser" | "xUser">; size: number }) {
  const a = projectAuthor(p);
  return a.avatar ? (
    <img src={a.avatar} alt="" loading="lazy" width={size} height={size} />
  ) : (
    <span className="avatar-initials" aria-hidden style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {a.initials}
    </span>
  );
}

/** Portada para proyectos sin video ni repo: no queda ninguna tarjeta vacía. */
function GeneratedCover({ p }: { p: CardProject }) {
  return (
    <span className={`card-cover card-cover-${p.kind}`} aria-hidden>
      <svg viewBox="0 0 120 40" preserveAspectRatio="none" className="card-cover-wave">
        {Array.from({ length: 24 }, (_, i) => {
          // Redondeado: Math.sin puede diferir en el último decimal entre Node y el navegador (hydration)
          const h = Math.round(6 + Math.abs(Math.sin(i * 1.7 + p.name.length) * 28));
          return <rect key={i} x={i * 5 + 1} y={20 - h / 2} width={2.4} height={h} rx={1.2} />;
        })}
      </svg>
      <span className="card-cover-label">{p.products[0] ?? KIND_LABEL[p.kind]}</span>
    </span>
  );
}

export function ProjectCard({
  p,
  onPlay,
  onTalk,
  fresh = false,
  preview = false,
}: {
  p: CardProject;
  onPlay?: (v: ModalVideo) => void;
  onTalk?: (a: TalkAgent) => void;
  fresh?: boolean;
  /** Vista previa en el formulario: sin enlaces activos */
  preview?: boolean;
}) {
  const demoYt = p.demoUrl ? youTubeId(p.demoUrl) : null;
  const media = demoYt
    ? ytThumb(demoYt)
    : p.owner && p.repo
      ? `https://opengraph.githubassets.com/1/${p.owner}/${p.repo}`
      : null;
  const Anchor = preview ? "span" : "a";
  const author = projectAuthor(p);
  const canTalk = !!p.agentId && p.agentLive !== false;
  const talk = () => p.agentId && onTalk?.({ agentId: p.agentId, name: p.name });
  const mediaHref = p.deployUrl ?? p.demoUrl ?? p.repoUrl;

  const mediaInner = media ? (
    <img key={media} src={media} alt={p.repo ? `Preview del repo ${p.owner}/${p.repo}` : ""} loading="lazy" />
  ) : p.kind === "code" && preview ? (
    <span className="card-media-empty" aria-hidden />
  ) : (
    <GeneratedCover p={p} />
  );

  return (
    <article className={`card is-interactive ${fresh ? "is-fresh" : ""}`} data-fx="tilt">
      {fresh && <span className="fresh-badge">Recién llegado</span>}
      {demoYt && !preview ? (
        <button
          className="card-media"
          style={{ border: 0, padding: 0, cursor: "pointer", width: "100%" }}
          onClick={() => onPlay?.({ id: demoYt, title: p.name, url: p.demoUrl! })}
          aria-label={`Ver demo de ${p.name}`}
        >
          {mediaInner}
          <div className="play">
            <span>
              <PlayIcon />
            </span>
          </div>
        </button>
      ) : canTalk && !mediaHref && !preview ? (
        <button
          className="card-media"
          style={{ border: 0, padding: 0, cursor: "pointer", width: "100%" }}
          onClick={talk}
          aria-label={`Hablar con el agente de ${p.name}`}
        >
          {mediaInner}
        </button>
      ) : (
        <Anchor
          className="card-media"
          {...(preview || !mediaHref ? {} : { href: mediaHref, target: "_blank", rel: "noreferrer", tabIndex: -1 })}
        >
          {mediaInner}
          {demoYt && (
            <div className="play">
              <span>
                <PlayIcon />
              </span>
            </div>
          )}
        </Anchor>
      )}
      <div className="card-body">
        <div className="project-author">
          {author.label ? <Avatar p={p} size={24} /> : <span className="avatar-empty" aria-hidden />}
          {author.href && !preview ? (
            <a href={author.href} target="_blank" rel="noreferrer">
              {author.label}
            </a>
          ) : (
            <span>{author.label || "Tu nombre"}</span>
          )}
        </div>
        <h3 className="h3">{p.name}</h3>
        <p className="card-text">{p.tagline}</p>
        <div className="tags">
          {p.kind !== "code" && <span className={`tag tag-kind tag-kind-${p.kind}`}>{KIND_LABEL[p.kind]}</span>}
          {p.products.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
        {p.audioUrl && (
          <audio className="card-audio" controls preload="none" src={p.audioUrl} aria-label={`Audio de ${p.name}`} />
        )}
        <div className="card-footer">
          <span className="repo-stats">
            {typeof p.stars === "number" && (
              <span>
                <StarIcon /> {p.stars}
              </span>
            )}
            {p.language && <span>{p.language}</span>}
          </span>
          <span className="project-actions">
            {canTalk &&
              (preview ? (
                <span className="btn btn-primary btn-xs">
                  <MicIcon width={13} height={13} /> Hablar con el agente
                </span>
              ) : (
                <button className="btn btn-primary btn-xs" onClick={talk}>
                  <MicIcon width={13} height={13} /> Hablar con el agente
                </button>
              ))}
            {p.deployUrl ? (
              <Anchor
                className="btn btn-secondary btn-xs"
                {...(preview ? {} : { href: p.deployUrl, target: "_blank", rel: "noreferrer" })}
              >
                {p.kind === "code" ? "Probar app" : "Abrir proyecto"} <ArrowUpRight width={13} height={13} />
              </Anchor>
            ) : (
              p.demoUrl &&
              !demoYt && (
                <Anchor
                  className="btn btn-secondary btn-xs"
                  {...(preview ? {} : { href: p.demoUrl, target: "_blank", rel: "noreferrer" })}
                >
                  Demo <ArrowUpRight width={13} height={13} />
                </Anchor>
              )
            )}
            {(p.repoUrl || (preview && p.kind === "code")) && (
              <Anchor
                className={`btn btn-xs ${canTalk ? "btn-secondary" : "btn-primary"}`}
                {...(preview ? {} : { href: p.repoUrl, target: "_blank", rel: "noreferrer" })}
              >
                <GitHubIcon width={13} height={13} /> Repo
              </Anchor>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}

/** Detecta proyectos que llegan en vivo (después de la primera carga). */
function useArrivals(projects: Project[]) {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Project[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(projects.map((p) => p.id));
      return;
    }
    const added = projects.filter((p) => !seen.current!.has(p.id));
    if (!added.length) return;
    added.forEach((p) => seen.current!.add(p.id));
    setFresh((f) => [...f, ...added]);
    const ids = new Set(added.map((p) => p.id));
    // No se limpia al cambiar `projects`: cada llegada tiene su propio temporizador
    timers.current.push(setTimeout(() => setFresh((f) => f.filter((p) => !ids.has(p.id))), 8000));
  }, [projects]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return fresh;
}

export function Showcase({ projects, products }: { projects: Project[]; products: readonly string[] }) {
  const [q, setQ] = useState("");
  const [product, setProduct] = useState<string>("__all");
  const [open, setOpen] = useState<ModalVideo | null>(null);
  const [talk, setTalk] = useState<TalkAgent | null>(null);
  const fresh = useArrivals(projects);
  const freshIds = useMemo(() => new Set(fresh.map((p) => p.id)), [fresh]);

  const used = useMemo(() => products.filter((pr) => projects.some((p) => p.products.includes(pr))), [projects, products]);
  const kinds = useMemo(
    () => (["elevenlabs", "nocode"] as const).filter((k) => projects.some((p) => p.kind === k)),
    [projects],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (product === "__all" ||
          (product.startsWith("kind:") ? `kind:${p.kind}` === product : p.products.includes(product))) &&
        (!needle ||
          [p.name, p.tagline, p.authorName, p.githubUser, p.xUser, p.repo, p.repoDescription].some((s) =>
            s?.toLowerCase().includes(needle),
          )),
    );
  }, [projects, q, product]);

  const toasts = (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {fresh.map((p) => (
          <motion.a
            key={p.id}
            href="#showcase"
            className="toast"
            layout
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: -40, transition: { duration: 0.3 } }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <Avatar p={p} size={42} />
            <span>
              <small>Nuevo en el showcase</small>
              <strong>{p.name}</strong>
              {projectAuthor(p).label && <> por {projectAuthor(p).label}</>}
            </span>
          </motion.a>
        ))}
      </AnimatePresence>
    </div>
  );

  if (!projects.length) {
    return (
      <div className="empty">
        <p>
          <strong style={{ color: "var(--fg)" }}>Sé el primero en el showcase.</strong>
          <br />
          ¿Construiste algo con ElevenLabs? Con código o directo en la plataforma, compártelo y aparece aquí al instante.
        </p>
        <Link href="/submit" className="btn btn-primary">
          Subir mi proyecto <ArrowRight />
        </Link>
        {toasts}
      </div>
    );
  }

  return (
    <>
      <div className="toolbar">
        <FilterChips
          id="products"
          label="Filtrar por producto"
          value={product}
          onChange={setProduct}
          options={[
            { value: "__all", label: "Todos", count: projects.length },
            ...kinds.map((k) => ({ value: `kind:${k}`, label: KIND_LABEL[k] })),
            ...used.map((pr) => ({ value: pr, label: pr })),
          ]}
        />
        <label className="search">
          <SearchIcon />
          <span className="sr-only">Buscar proyectos</span>
          <input type="search" placeholder="Buscar proyecto o persona" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      {filtered.length ? (
        <div className="grid">
          <AnimatePresence mode="popLayout">
            {filtered.map((p, i) => (
              <GridItem key={p.id} index={i}>
                <ProjectCard p={p} onPlay={setOpen} onTalk={setTalk} fresh={freshIds.has(p.id)} />
              </GridItem>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="empty">
          <p>Ningún proyecto coincide con la búsqueda.</p>
        </div>
      )}

      {toasts}
      <AnimatePresence>{open && <VideoModal key={open.id} video={open} onClose={() => setOpen(null)} />}</AnimatePresence>
      <AnimatePresence>{talk && <AgentDock key={talk.agentId} agent={talk} onClose={() => setTalk(null)} />}</AnimatePresence>
    </>
  );
}
