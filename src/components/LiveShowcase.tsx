"use client";

import { usePreloadedQuery, type Preloaded } from "convex/react";
import type { api } from "../../convex/_generated/api";
import { Showcase } from "./Showcase";

/**
 * Showcase en tiempo real: se renderiza en el servidor con los datos iniciales y
 * después queda suscrito a Convex. Un proyecto nuevo aparece sin recargar.
 */
export function LiveShowcase({
  preloaded,
  products,
}: {
  preloaded: Preloaded<typeof api.projects.listPublished>;
  products: readonly string[];
}) {
  const projects = usePreloadedQuery(preloaded);
  return <Showcase projects={projects} products={products} />;
}
