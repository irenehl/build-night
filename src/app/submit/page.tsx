import type { Metadata } from "next";
import { site } from "@/config/site";
import { Reveal, SplitWords } from "@/components/fx/motion";
import { SubmitForm } from "./SubmitForm";

export const metadata: Metadata = { title: "Subir proyecto" };

const STEPS = [
  "Pega el link de tu repo público de GitHub.",
  "Cuéntanos en una frase qué hace y qué productos de ElevenLabs usa.",
  "Opcional: agrega un video de demo (YouTube) para que se vea en la tarjeta.",
];

export default function SubmitPage() {
  return (
    <div className="form-page">
      <div className="container">
        <header className="submit-head">
          <Reveal y={10}>
            <span className="mono muted">Showcase · Máximo {site.limits.maxProjectsPerUser} proyectos por persona</span>
          </Reveal>
          <SplitWords as="h1" className="h2 submit-title" text="Comparte lo que construiste con ElevenLabs" onMount />
          <div className="steps-inline" role="list">
            {STEPS.map((s, i) => (
              <Reveal key={i} className="step" role="listitem" delay={0.3 + i * 0.1} y={14}>
                <b>{i + 1}</b>
                <span>{s}</span>
              </Reveal>
            ))}
          </div>
        </header>
        <Reveal delay={0.35}>
          <SubmitForm products={site.products} />
        </Reveal>
      </div>
    </div>
  );
}
