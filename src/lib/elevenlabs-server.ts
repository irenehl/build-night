import "server-only";

/**
 * ¿Existe el agente? Usa el endpoint público que consulta el propio widget
 * (no necesita API key). false = no existe; null = no se pudo verificar
 * (no bloqueamos el envío por una caída de ElevenLabs).
 */
export async function agentExists(agentId: string): Promise<boolean | null> {
  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/convai/agents/${encodeURIComponent(agentId)}/widget`, {
      headers: { "user-agent": "ElevenLabsShowcase" },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 404) return false;
    return res.ok ? true : null;
  } catch {
    return null;
  }
}
