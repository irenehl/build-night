"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Project } from "@/lib/types";
import { youTubeId, ytThumb } from "@/lib/youtube";
import { ArrowRight, ArrowUpRight, GitHubIcon, PlayIcon, SearchIcon, StarIcon } from "./icons";
import { VideoModal, type ModalVideo } from "./VideoModal";

function ProjectCard({ p, onPlay }: { p: Project; onPlay: (v: ModalVideo) => void }) {
  const demoYt = p.demoUrl ? youTubeId(p.demoUrl) : null;
  const preview = demoYt ? ytThumb(demoYt) : `https://opengraph.githubassets.com/1/${p.owner}/${p.repo}`;

  return (
    <article className="card is-interactive">
      {demoYt ? (
        <button
          className="card-media"
          style={{ border: 0, padding: 0, cursor: "pointer", width: "100%" }}
          onClick={() => onPlay({ id: demoYt, title: p.name, url: p.demoUrl! })}
          aria-label={`Ver demo de ${p.name}`}
        >
          <img src={preview} alt="" loading="lazy" />
          <div className="play">
            <span>
              <PlayIcon />
            </span>
          </div>
        </button>
      ) : (
        <a className="card-media" href={p.demoUrl ?? p.repoUrl} target="_blank" rel="noreferrer" tabIndex={-1}>
          <img src={preview} alt={`Preview del repo ${p.owner}/${p.repo}`} loading="lazy" />
        </a>
      )}
      <div className="card-body">
        <div className="project-author">
          <img src={`https://github.com/${p.githubUser}.png?size=48`} alt="" loading="lazy" />
          <a href={`https://github.com/${p.githubUser}`} target="_blank" rel="noreferrer">
            @{p.githubUser}
          </a>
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
            {p.demoUrl && !demoYt && (
              <a className="btn btn-secondary btn-xs" href={p.demoUrl} target="_blank" rel="noreferrer">
                Demo <ArrowUpRight width={13} height={13} />
              </a>
            )}
            <a className="btn btn-primary btn-xs" href={p.repoUrl} target="_blank" rel="noreferrer">
              <GitHubIcon width={13} height={13} /> Repo
            </a>
          </span>
        </div>
      </div>
    </article>
  );
}

export function Showcase({ projects, products }: { projects: Project[]; products: readonly string[] }) {
  const [q, setQ] = useState("");
  const [product, setProduct] = useState<string | null>(null);
  const [open, setOpen] = useState<ModalVideo | null>(null);

  const used = useMemo(() => products.filter((pr) => projects.some((p) => p.products.includes(pr))), [projects, products]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (!product || p.products.includes(product)) &&
        (!needle ||
          [p.name, p.tagline, p.githubUser, p.repo, p.repoDescription ?? ""].some((s) => s.toLowerCase().includes(needle))),
    );
  }, [projects, q, product]);

  if (!projects.length) {
    return (
      <div className="empty">
        <p>
          <strong style={{ color: "var(--fg)" }}>Sé el primero en el showcase.</strong>
          <br />
          ¿Construiste algo con ElevenLabs? Comparte tu repo y aparece aquí.
        </p>
        <Link href="/submit" className="btn btn-primary">
          Subir mi proyecto <ArrowRight />
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filtrar por producto">
          <button className="chip" aria-pressed={!product} onClick={() => setProduct(null)}>
            Todos <span className="chip-count">{projects.length}</span>
          </button>
          {used.map((pr) => (
            <button key={pr} className="chip" aria-pressed={product === pr} onClick={() => setProduct(product === pr ? null : pr)}>
              {pr}
            </button>
          ))}
        </div>
        <label className="search">
          <SearchIcon />
          <span className="sr-only">Buscar proyectos</span>
          <input type="search" placeholder="Buscar proyecto o usuario" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      {filtered.length ? (
        <div className="grid">
          {filtered.map((p) => (
            <ProjectCard key={p.id} p={p} onPlay={setOpen} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>Ningún proyecto coincide con la búsqueda.</p>
        </div>
      )}

      {open && <VideoModal video={open} onClose={() => setOpen(null)} />}
    </>
  );
}
