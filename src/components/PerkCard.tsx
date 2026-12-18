"use client";

import { motion } from "motion/react";
import { site } from "@/config/site";
import { EASE } from "./fx/motion";
import { ArrowRight, GiftIcon } from "./icons";

/** Tarjeta grande del Plan Creator para asistentes (arriba del titular del hero). */
export function PerkCard() {
  const { perk } = site;
  return (
    <motion.a
      href={perk.url}
      target="_blank"
      rel="noopener noreferrer"
      className="perk-card"
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
    >
      <span className="perk-inner">
        <span className="perk-badge" aria-hidden>
          <GiftIcon width={22} height={22} />
        </span>
        <span className="perk-text">
          <strong>{perk.title}</strong>
          <span>{perk.body}</span>
        </span>
        <span className="btn btn-primary perk-btn">
          {perk.cta} <ArrowRight />
        </span>
      </span>
    </motion.a>
  );
}
