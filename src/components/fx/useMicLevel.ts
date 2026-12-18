"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MicState = "off" | "starting" | "on" | "denied" | "unsupported";

/**
 * Nivel de volumen del micrófono (0..1) para animar el orb.
 * El audio se analiza en el navegador y nunca se graba ni se envía.
 */
export function useMicLevel() {
  const levelRef = useRef(0);
  const [state, setState] = useState<MicState>("off");
  const cleanup = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    cleanup.current?.();
    cleanup.current = null;
    levelRef.current = 0;
    setState("off");
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      let raf = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += ((v - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / data.length);
        levelRef.current = Math.min(1, Math.max(0, (rms - 0.01) * 5));
        raf = requestAnimationFrame(tick);
      };
      tick();
      cleanup.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
      };
      setState("on");
    } catch {
      setState("denied");
    }
  }, []);

  useEffect(() => () => cleanup.current?.(), []);

  return { levelRef, state, start, stop };
}
