"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { site } from "@/config/site";
import { agentTalkUrl } from "@/lib/elevenlabs";
import { EASE } from "./fx/motion";
import { ArrowUpRight } from "./icons";

export interface TalkAgent {
  agentId: string;
  name: string;
}

/** Carga el script del widget una sola vez para toda la página. */
function loadWidgetScript() {
  if (document.querySelector(`script[data-convai-widget]`)) return;
  const s = document.createElement("script");
  s.src = site.agentWidgetScript;
  s.async = true;
  s.type = "text/javascript";
  s.dataset.convaiWidget = "";
  document.body.appendChild(s);
}

/**
 * Widget oficial de ElevenLabs para hablar con el agente de un proyecto.
 * El widget se dibuja solo (flotante, abajo a la derecha); aquí va una barra
 * que dice con quién estás hablando y permite cerrarlo. La llamada no empieza
 * hasta que la persona toca el botón dentro del widget.
 * Usar dentro de <AnimatePresence>.
 */
export function AgentDock({ agent, onClose }: { agent: TalkAgent; onClose: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadWidgetScript();
    const host = hostRef.current;
    if (!host) return;
    const el = document.createElement("elevenlabs-convai");
    el.setAttribute("agent-id", agent.agentId);
    el.setAttribute("default-expanded", "true");
    host.appendChild(el);
    // Al cerrar o cambiar de agente se quita el widget (y con él la llamada)
    return () => el.remove();
  }, [agent.agentId]);

  return (
    <>
      <div ref={hostRef} />
      <motion.div
        className="agent-dock"
        role="status"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        <span className="live-dot" aria-hidden />
        <span className="agent-dock-text">
          <small>Agente de la comunidad</small>
          <strong>{agent.name}</strong>
        </span>
        <a className="agent-dock-link" href={agentTalkUrl(agent.agentId)} target="_blank" rel="noreferrer" aria-label="Abrir en ElevenLabs">
          <ArrowUpRight width={14} height={14} />
        </a>
        <button className="btn btn-xs agent-dock-close" onClick={onClose}>
          Cerrar
        </button>
      </motion.div>
    </>
  );
}
