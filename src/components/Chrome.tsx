"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { Logo } from "./brand";
import { EASE } from "./fx/motion";
import { GiftIcon } from "./icons";

const NAV = [
  { href: "/#novedades", label: "Novedades" },
  { href: "/#tutoriales", label: "Tutoriales" },
  { href: "/#showcase", label: "Showcase" },
];

/** Franja superior del evento, como el anuncio de elevenlabs.io. */
function EventBar() {
  return (
    <div className="event-bar">
      <span className="event-bar-live hide-mobile">
        <i className="live-dot" />
        Evento comunitario de <b>{site.organizer.name}</b> en colaboración con ElevenLabs
      </span>
      <span className="event-bar-sep" aria-hidden />
      <a href={site.perk.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-xs event-bar-perk">
        <GiftIcon width={14} height={14} />
        {site.perk.short}
      </a>
    </div>
  );
}

export function Header() {
  const [atTop, setAtTop] = useState(true);
  const [open, setOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(64);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Bloquea el scroll mientras el menú está abierto (los links lo cierran al tocarlos)
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <EventBar />
      <header ref={headerRef} className="header" data-top={atTop}>
        <div className="container header-inner">
          <Logo />
          <nav className="header-nav" aria-label="Principal">
            {NAV.map(({ href, label }) => (
              <Link key={href} className="nav-link" href={href}>
                {label}
              </Link>
            ))}
            <a className="nav-link" href={site.links.docs} target="_blank" rel="noreferrer">
              Docs
            </a>
          </nav>
          <div className="header-actions">
            <a className="btn btn-pill-light btn-sm hide-mobile" href={site.links.discord} target="_blank" rel="noreferrer">
              Discord
            </a>
            <Link className="btn btn-primary btn-sm" href="/submit">
              <span className="hide-mobile">Subir proyecto</span>
              <span className="show-mobile">Subir</span>
            </Link>
            <button
              type="button"
              className="menu-toggle show-mobile"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => {
                // El menú arranca justo debajo del header (que baja cuando la franja del evento está visible)
                setMenuTop(Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 64));
                setOpen((o) => !o);
              }}
            >
              <span data-open={open} aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            style={{ top: menuTop }}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <nav aria-label="Menú" className="container">
              {NAV.map(({ href, label }, i) => (
                <motion.div
                  key={href}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: EASE, delay: 0.04 * i }}
                >
                  <Link className="mobile-menu-link" href={href} onClick={() => setOpen(false)}>
                    {label}
                  </Link>
                </motion.div>
              ))}
              <a className="mobile-menu-link" href={site.links.docs} target="_blank" rel="noreferrer">
                Docs
              </a>
              <div className="mobile-menu-actions">
                <a className="btn btn-primary btn-lg perk-menu-btn" href={site.perk.url} target="_blank" rel="noopener noreferrer">
                  <GiftIcon /> {site.perk.cta}
                </a>
                <Link className="btn btn-primary btn-lg" href="/submit" onClick={() => setOpen(false)}>
                  Subir proyecto
                </Link>
                <a className="btn btn-pill-light btn-lg" href={site.links.discord} target="_blank" rel="noreferrer">
                  Discord
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <span>
            {site.eventName} · Organizado por{" "}
            <a className="footer-org" href={site.organizer.url} target="_blank" rel="noreferrer">
              {site.organizer.name}
            </a>
            . Sitio comunitario, no es un sitio oficial de ElevenLabs.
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
        <p className="footer-legal">
          ElevenLabs y el logo de ElevenLabs son marcas de ElevenLabs. Ai Labs y su logo son marcas de Ai Labs. Los proyectos
          del showcase pertenecen a sus autores.
        </p>
      </div>
    </footer>
  );
}
