"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Orb en WebGL al estilo de los agentes de voz de ElevenLabs: una esfera de
 * gradientes pastel que fluye, sigue al cursor y puede "hablar" (se deforma
 * como si estuviera en una conversación de voz). Si no hay WebGL cae al orb en CSS.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_level;
uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 c4;

float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.02; a *= 0.5; } return v; }

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y) * 2.0;
  float t = u_time * 0.22;
  vec2 m = u_mouse * 0.14;
  vec2 p = uv - m * 0.35;
  float r = length(p);
  float ang = atan(p.y, p.x);

  // Borde que respira y se deforma con la voz
  float wob = fbm(vec3(cos(ang) * 1.3, sin(ang) * 1.3, t * 2.2)) - 0.5;
  float R = 0.70 + wob * (0.07 + u_level * 0.38) + u_level * 0.07;
  float inside = smoothstep(R, R - 0.012, r);

  float z = sqrt(max(0.0, 1.0 - (r * r) / (R * R)));
  vec3 n = normalize(vec3(p / R, z));

  // Campo de color que fluye (domain warping)
  vec3 q = vec3(n.xy * 1.35 + m * 1.5, t);
  float w1 = fbm(q);
  float w2 = fbm(q * 1.3 + vec3(w1 * 2.0, -w1 * 1.6, t * 0.8 + u_level));
  float f = fbm(q + vec3(w2 * 2.6, w2 * 1.3, 0.0));
  vec3 col = mix(c1, c2, smoothstep(0.25, 0.75, f));
  col = mix(col, c3, smoothstep(0.38, 0.82, w2));
  col = mix(col, c4, smoothstep(0.55, 0.95, w1) * 0.85);

  vec3 L = normalize(vec3(-0.45 + m.x * 2.0, 0.55 + m.y * 2.0, 0.8));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 22.0);
  float fres = pow(1.0 - z, 2.4);
  col = col * (0.72 + 0.38 * diff) + spec * 0.55 + fres * 0.28 + u_level * 0.10;

  // El halo se apaga antes del borde del canvas para no dibujar un recuadro
  float glow = exp(-max(r - R, 0.0) * 5.5) * (1.0 - inside) * (0.32 + u_level * 0.7) * smoothstep(0.98, 0.8, r);
  vec3 glowCol = mix(c2, c1, 0.5 + 0.5 * sin(t * 3.0));
  vec3 outc = col * inside + glowCol * glow;
  gl_FragColor = vec4(outc, max(inside, glow));
}
`;

// Mismos pasteles que --orb-1..4 en globals.css
const COLORS = ["#a8d8ff", "#c9b8ff", "#ffc4a3", "#b5f0dc"];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Envolvente de "habla" sintética: sílabas a ritmo irregular, acentos y
 * frases de unos segundos separadas por pausas suaves, como turnos de una
 * conversación de voz.
 */
function speech(t: number) {
  const syll = Math.max(0, Math.sin(t * 9.3 + Math.sin(t * 1.7) * 2.2)) ** 1.5;
  const stress = 0.5 + 0.3 * Math.sin(t * 2.3) + 0.2 * Math.sin(t * 5.1 + 1.3);
  const phrase = smooth(-0.35, 0.1, Math.sin(t * 0.75) + 0.25 * Math.sin(t * 0.31));
  return 0.06 + syll * stress * 0.55 * phrase;
}

export function OrbGL({
  className = "",
  talking = false,
}: {
  className?: string;
  /** true = el orb "habla" solo, como si estuviera en una conversación de voz */
  talking?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) {
      setFailed(true);
      return;
    }

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram()!;
    if (!vs || !fs) {
      setFailed(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("u_res");
    const uTime = u("u_time");
    const uMouse = u("u_mouse");
    const uLevel = u("u_level");
    COLORS.forEach((c, i) => gl.uniform3fv(u(`c${i + 1}`), rgb(c)));
    gl.clearColor(0, 0, 0, 0);

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let level = 0;
    let visible = true;
    let raf = 0;
    const t0 = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const clamp = (v: number) => Math.max(-1.5, Math.min(1.5, v));
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2));
      mouse.ty = -clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2));
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const t = reduce ? 4 : (now - t0) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      const talk = talking && !reduce ? speech((now - t0) / 1000) : 0;
      const idle = reduce ? 0 : 0.03 + 0.025 * Math.sin(t * 1.4);
      const target = Math.max(talk, idle);
      level += (target - level) * (target > level ? 0.3 : 0.07);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uLevel, level);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", kick);
    kick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", kick);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [talking]);

  if (failed) return <div className={`orb ${className}`} aria-hidden />;
  return <canvas ref={canvasRef} className={`orb-gl ${className}`} aria-hidden />;
}
