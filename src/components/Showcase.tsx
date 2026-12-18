"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Project } from "@/lib/types";
import { youTubeId, ytThumb } from "@/lib/youtube";
import { EASE } from "./fx/motion";
import { FilterChips, GridItem } from "./NewsFeed";
import { ArrowRight, ArrowUpRight, GitHubIcon, PlayIcon, SearchIcon, StarIcon } from "./icons";
import { VideoModal, type ModalVideo } from "./VideoModal";

export type CardProject = Pick<Project, "name" | "tagline" | "owner" | "repo" | "repoUrl" | "githubUser" | "products"> &
  Partial<Pick<Project, "demoUrl" | "deployUrl" | "stars" | "language">>;

export function ProjectCard({
  p,
  onPlay,
  fresh = false,
  preview = false,
}: {
  p: CardProject;
  onPlay?: (v: ModalVideo) => void;
  fresh?: boolean;
  /** Vista previa en el formulario: sin enlaces activos */
  preview?: boolean;
}) {
  const demoYt = p.demoUrl ? youTubeId(p.demoUrl) : null;
  const preview_ = demoYt
    ? ytThumb(demoYt)
    : p.owner && p.repo
      ? `https://opengraph.githubassets.com/1/${p.owner}/${p.repo}`
      : null;
  const Anchor = preview ? "span" : "a";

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
          {preview_ && <img src={preview_} alt="" loading="lazy" />}
          <div className="play">
            <span>
              <PlayIcon />
            </span>
          </div>
        </button>
      ) : (
        <Anchor
          className="card-media"
          {...(preview ? {} : { href: p.deployUrl ?? p.demoUrl ?? p.repoUrl, target: "_blank", rel: "noreferrer", tabIndex: -1 })}
        >
          {preview_ ? (
            <img key={preview_} src={preview_} alt={`Preview del repo ${p.owner}/${p.repo}`} loading="lazy" />
          ) : (
            <span className="card-media-empty" aria-hidden />
          )}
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
          {p.githubUser ? (
            <img src={`https://github.com/${p.githubUser}.png?size=48`} alt="" loading="lazy" />
          ) : (
            <span className="avatar-empty" aria-hidden />
          )}
          <Anchor {...(preview ? {} : { href: `https://github.com/${p.githubUser}`, target: "_blank", rel: "noreferrer" })}>
            @{p.githubUser || "usuario"}
          </Anchor>
        </div>
        <h3 className="h3">{p.name}</h3>
        <p className="card-text">{p.tagline}</p>
        <div className="tags">
          {p.products.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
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
            {p.deployUrl ? (
              <Anchor
                className="btn btn-secondary btn-xs"
                {...(preview ? {} : { href: p.deployUrl, target: "_blank", rel: "noreferrer" })}
              >
                Probar app <ArrowUpRight width={13} height={13} />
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
            <Anchor
              className="btn btn-primary btn-xs"
              {...(preview ? {} : { href: p.repoUrl, target: "_blank", rel: "noreferrer" })}
            >
              <GitHubIcon width={13} height={13} /> Repo
            </Anchor>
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
  const fresh = useArrivals(projects);
  const freshIds = useMemo(() => new Set(fresh.map((p) => p.id)), [fresh]);

  const used = useMemo(() => products.filter((pr) => projects.some((p) => p.products.includes(pr))), [projects, products]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (product === "__all" || p.products.includes(product)) &&
        (!needle ||
          [p.name, p.tagline, p.githubUser, p.repo, p.repoDescription ?? ""].some((s) => s.toLowerCase().includes(needle))),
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
            <img src={`https://github.com/${p.githubUser}.png?size=64`} alt="" />
            <span>
              <small>Nuevo en el showcase</small>
              <strong>{p.name}</strong> por @{p.githubUser}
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
          ¿Construiste algo con ElevenLabs? Comparte tu repo y aparece aquí al instante.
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
          options={[{ value: "__all", label: "Todos", count: projects.length }, ...used.map((pr) => ({ value: pr, label: pr }))]}
        />
        <label className="search">
          <SearchIcon />
          <span className="sr-only">Buscar proyectos</span>
          <input type="search" placeholder="Buscar proyecto o usuario" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      {filtered.length ? (
        <div className="grid">
          <AnimatePresence mode="popLayout">
            {filtered.map((p, i) => (
              <GridItem key={p.id} index={i}>
                <ProjectCard p={p} onPlay={setOpen} fresh={freshIds.has(p.id)} />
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
    </>
  );
}
