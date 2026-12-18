import { ConvexError } from "convex/values";

/**
 * Las mutaciones solo las llama el servidor de Next.js (server actions), que
 * valida antes (GitHub, admin, rate limit). Se protege con un secreto compartido
 * guardado como variable de entorno en Convex y en Next.js, nunca en el código.
 */
export function assertServer(secret: string) {
  const expected = process.env.SHOWCASE_SERVER_SECRET;
  if (!expected) throw new ConvexError("SHOWCASE_SERVER_SECRET no está configurado en Convex");
  if (secret.length !== expected.length) throw new ConvexError("No autorizado");
  let diff = 0;
  for (let i = 0; i < secret.length; i++) diff |= secret.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) throw new ConvexError("No autorizado");
}
