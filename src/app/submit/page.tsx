import type { Metadata } from "next";
import { site } from "@/config/site";
import { SubmitForm } from "./SubmitForm";

export const metadata: Metadata = { title: "Subir proyecto" };

export default function SubmitPage() {
  return (
    <div className="form-page">
      <div className="container form-shell">
        <aside className="form-aside">
          <span className="mono muted">Showcase</span>
          <h1 className="h2">Comparte lo que construiste con ElevenLabs</h1>
          <p className="lead" style={{ maxWidth: "40ch" }}>
            Solo necesitamos tu repo público de GitHub y tu usuario. Tu proyecto aparece en el showcase con la preview del repo.
          </p>
          <ol className="steps">
            <li>
              <b>1</b>Pega el link de tu repo público de GitHub.
            </li>
            <li>
              <b>2</b>Cuéntanos en una frase qué hace y qué productos de ElevenLabs usa.
            </li>
            <li>
              <b>3</b>Opcional: agrega un video de demo (YouTube) para que se vea en la tarjeta.
            </li>
            <li>
              <b>i</b>Máximo {site.limits.maxProjectsPerUser} proyectos por persona.
            </li>
          </ol>
        </aside>
        <SubmitForm products={site.products} />
      </div>
    </div>
  );
}
