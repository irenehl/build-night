/**
 * Helpers de ElevenLabs que sirven en el cliente y en el servidor.
 * (La verificación contra la API vive en `elevenlabs-server.ts`.)
 */

/** IDs nuevos: `agent_` + minúsculas y dígitos. IDs viejos: 20 caracteres alfanuméricos. */
const AGENT_ID = /^(?:agent_[a-z\d]{16,48}|[A-Za-z\d]{20})$/;

/**
 * Saca el agent_id de lo que peguen: el link público
 * (`elevenlabs.io/app/talk-to?agent_id=…`), un link del dashboard o el ID solo.
 */
export function parseAgentId(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  if (AGENT_ID.test(s)) return s;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/(^|\.)elevenlabs\.io$/i.test(u.hostname)) return null;
    const q = u.searchParams.get("agent_id") ?? u.searchParams.get("agentId");
    if (q && AGENT_ID.test(q)) return q;
    const inPath = u.pathname.match(/agent_[a-z\d]{16,48}/);
    return inPath ? inPath[0] : null;
  } catch {
    return null;
  }
}

/** Link público para hablar con el agente en elevenlabs.io. */
export const agentTalkUrl = (agentId: string) =>
  `https://elevenlabs.io/app/talk-to?agent_id=${encodeURIComponent(agentId)}`;
