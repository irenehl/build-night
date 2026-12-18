import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./brand";

export function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <Logo />
        <nav className="header-nav" aria-label="Principal">
          <Link className="nav-link" href="/#novedades">
            Novedades
          </Link>
          <Link className="nav-link" href="/#tutoriales">
            Tutoriales
          </Link>
          <Link className="nav-link" href="/#showcase">
            Showcase
          </Link>
          <Link className="btn btn-primary btn-sm" href="/submit" style={{ marginLeft: 8 }}>
            Subir proyecto
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>
          {site.eventName} · Hecho con la API de ElevenLabs
        </span>
        <div className="footer-links">
          <a href={site.links.x} target="_blank" rel="noreferrer">
            X
          </a>
          <a href={site.links.discord} target="_blank" rel="noreferrer">
            Discord
          </a>
          <a href={site.links.youtube} target="_blank" rel="noreferrer">
            YouTube
          </a>
          <a href={site.links.docs} target="_blank" rel="noreferrer">
            Docs
          </a>
        </div>
      </div>
    </footer>
  );
}
