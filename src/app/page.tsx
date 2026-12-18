import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, DiscordIcon, XIcon, YouTubeIcon } from "@/components/icons";
import { HeroStage } from "@/components/HeroStage";
import { NewsFeed } from "@/components/NewsFeed";
import { LiveShowcase } from "@/components/LiveShowcase";
import { Ticker } from "@/components/Ticker";
import { Tutorials } from "@/components/Tutorials";
import { OrbGL } from "@/components/fx/OrbGL";
import { Reveal, SplitWords } from "@/components/fx/motion";
import { site } from "@/config/site";
import { getHomeData } from "@/lib/feeds";
import { preloadQuery } from "convex/nextjs";
import { api } from "../../convex/_generated/api";

export const dynamic = "force-dynamic";

function SectionHead({ index, title, text, action }: { index: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <Reveal y={12}>
          <span className="mono section-index">{index}</span>
        </Reveal>
        <SplitWords className="h2" text={title} />
        <Reveal delay={0.15} y={16}>
          <p>{text}</p>
        </Reveal>
      </div>
      {action && <Reveal delay={0.25}>{action}</Reveal>}
    </div>
  );
}

export default async function Home() {
  const [{ news, videos }, preloaded] = await Promise.all([getHomeData(), preloadQuery(api.projects.listPublished, {})]);

  return (
    <>
      <HeroStage preloaded={preloaded} newsCount={news.length} videoCount={videos.length} ticker={<Ticker items={news} />} />

      <section id="novedades" className="section section-alt">
        <div className="container">
          <SectionHead
            index="01 — Novedades"
            title="Lo último de ElevenLabs"
            text="Anuncios de X y Discord, más el changelog de la API y el blog, en un solo lugar."
          />
          <NewsFeed items={news} />
        </div>
      </section>

      <section id="tutoriales" className="section">
        <div className="container">
          <SectionHead
            index="02 — Tutoriales"
            title="Aprende viendo"
            text="Los videos más recientes de ElevenLabs y ElevenLabs Developers. Pasa el cursor para explorar."
            action={
              <a className="btn btn-secondary btn-sm" href={site.links.youtubeDevs} target="_blank" rel="noreferrer">
                <YouTubeIcon style={{ color: "var(--youtube)" }} /> Canal de developers
              </a>
            }
          />
          <Tutorials videos={videos} />
        </div>
      </section>

      <section id="showcase" className="section section-alt">
        <div className="container">
          <SectionHead
            index="03 — Showcase en vivo"
            title="Construido con ElevenLabs"
            text="Proyectos de la comunidad. Se actualiza solo: cuando alguien sube algo, aparece aquí al instante."
            action={
              <Link href="/submit" className="btn btn-primary btn-sm">
                Subir proyecto <ArrowRight />
              </Link>
            }
          />
          <LiveShowcase preloaded={preloaded} products={site.products} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <div className="cta-orb">
                <OrbGL talkOnHover={false} />
              </div>
              <div>
                <SplitWords className="h2" text="Únete a la comunidad" />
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
          </Reveal>
        </div>
      </section>
    </>
  );
}
