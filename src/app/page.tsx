import Link from "next/link";
import { Orb } from "@/components/brand";
import { ArrowRight, DiscordIcon, XIcon, YouTubeIcon } from "@/components/icons";
import { NewsFeed } from "@/components/NewsFeed";
import { LiveShowcase } from "@/components/LiveShowcase";
import { Tutorials } from "@/components/Tutorials";
import { site } from "@/config/site";
import { getHomeData } from "@/lib/feeds";
import { preloadQuery, preloadedQueryResult } from "convex/nextjs";
import { api } from "../../convex/_generated/api";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ news, videos }, preloaded] = await Promise.all([getHomeData(), preloadQuery(api.projects.listPublished, {})]);
  const projects = preloadedQueryResult(preloaded);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-pill">
              <b>En vivo</b>
              {site.eventName}
              {site.eventLocation && ` · ${site.eventLocation}`}
            </span>
            <h1 className="display">
              Lo nuevo de ElevenLabs.
              <br />
              <span style={{ color: "var(--fg-subtle)" }}>Y lo que construyes con ello.</span>
            </h1>
            <p className="lead">
              Novedades de X, Discord y el changelog, tutoriales en video, y un showcase con los proyectos de la comunidad.
            </p>
            <div className="hero-actions">
              <Link href="/submit" className="btn btn-primary">
                Subir mi proyecto <ArrowRight />
              </Link>
              <Link href="#novedades" className="btn btn-secondary">
                Ver novedades
              </Link>
            </div>
            <div className="hero-stats">
              <div>
                <strong>{projects.length}</strong>
                <span>{projects.length === 1 ? "proyecto" : "proyectos"}</span>
              </div>
              <div>
                <strong>{news.length}</strong>
                <span>{news.length === 1 ? "novedad" : "novedades"}</span>
              </div>
              <div>
                <strong>{videos.length}</strong>
                <span>{videos.length === 1 ? "tutorial" : "tutoriales"}</span>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <Orb wave />
          </div>
        </div>
      </section>

      <section id="novedades" className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="mono muted">01 — Novedades</span>
              <h2 className="h2">Lo último de ElevenLabs</h2>
              <p>Anuncios de X y Discord, más el changelog de la API y el blog, en un solo lugar.</p>
            </div>
          </div>
          <NewsFeed items={news} />
        </div>
      </section>

      <section id="tutoriales" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="mono muted">02 — Tutoriales</span>
              <h2 className="h2">Aprende viendo</h2>
              <p>Los videos más recientes de ElevenLabs y ElevenLabs Developers.</p>
            </div>
            <a className="btn btn-secondary btn-sm" href={site.links.youtubeDevs} target="_blank" rel="noreferrer">
              <YouTubeIcon style={{ color: "var(--youtube)" }} /> Canal de developers
            </a>
          </div>
          <Tutorials videos={videos} />
        </div>
      </section>

      <section id="showcase" className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="mono muted">03 — Showcase</span>
              <h2 className="h2">Construido con ElevenLabs</h2>
              <p>Proyectos de la comunidad. Explora el código, mira la demo y busca inspiración.</p>
            </div>
            <Link href="/submit" className="btn btn-primary btn-sm">
              Subir proyecto <ArrowRight />
            </Link>
          </div>
          <LiveShowcase preloaded={preloaded} products={site.products} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <Orb />
            <div>
              <h2 className="h2">Únete a la comunidad</h2>
              <p>Sigue los anuncios en tiempo real y comparte lo que estás construyendo con otros builders.</p>
            </div>
            <div className="social-row">
              <a className="btn" href={site.links.discord} target="_blank" rel="noreferrer">
                <DiscordIcon /> Discord
              </a>
              <a className="btn" href={site.links.x} target="_blank" rel="noreferrer">
                <XIcon /> @elevenlabs
              </a>
              <a className="btn btn-primary" href={site.links.signup} target="_blank" rel="noreferrer">
                Crear cuenta gratis
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
