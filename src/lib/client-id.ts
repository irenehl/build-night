import "server-only";
import { createHmac, randomUUID } from "crypto";
import { cookies, headers } from "next/headers";

/**
 * IP del cliente detrás del proxy del hosting.
 *
 * X-Forwarded-For = "<lo que mande el cliente>, …, <IP que agregó nuestro proxy>".
 * Lo de la izquierda lo controla el cliente (se puede falsificar); lo confiable es
 * lo que agregan nuestros proxies a la derecha. TRUSTED_PROXY_HOPS = cuántos proxies
 * propios hay delante (Cloud Run / ALB / la mayoría de hostings: 1).
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS ?? 1));
  const parts = (h.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts[parts.length - hops] ?? parts[0] ?? h.get("x-real-ip") ?? "unknown";
}

/** Hash con secreto: en la base nunca quedan IPs en claro. */
export function hashKey(value: string): string {
  const secret = process.env.SHOWCASE_SERVER_SECRET ?? "";
  return createHmac("sha256", secret).update(value).digest("hex").slice(0, 32);
}

const DEVICE_COOKIE = "el_device";

/** Id aleatorio por navegador (cookie httpOnly). Se crea en el primer envío. */
export async function getOrCreateDeviceId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(DEVICE_COOKIE)?.value;
  if (existing && /^[0-9a-f-]{36}$/.test(existing)) return existing;
  const id = randomUUID();
  jar.set(DEVICE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return id;
}
