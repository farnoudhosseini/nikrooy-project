"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/* farnoudhosseini */ /* PixelCard: a canvas grid of pixels that reveals in a wave from the centre or the pointer,
twinkles, swells under a spring-follow spotlight and ripples on click. Ported from the React Bits idea
(reactbits.dev) through the nxui implementation; the surface comes from the site's glass tokens. */

export type PixelCardTrigger = "hover" | "click" | "always";
export type PixelCardShape = "square" | "circle" | "diamond";

export type PixelCardProps = {
  colors?: string[];
  glowColor?: string;
  // farnoudhosseini */ Distance between pixels, in px.
  gap?: number;
  // farnoudhosseini */ Twinkle speed, 0–100; 0 holds the pixels still.
  speed?: number;
  pixelSize?: number;
  shape?: PixelCardShape;
  origin?: "center" | "pointer";
  revealDuration?: number;
  spotlight?: number;
  glow?: number;
  opacity?: number;
  fade?: number;
  trigger?: PixelCardTrigger;
  clickPulse?: boolean;
  intro?: boolean;
  introDelay?: number;
  noFocus?: boolean;
  radius?: number;
  className?: string;
  children?: ReactNode;
};

type Settings = {
  colors: string[];
  gap: number;
  speed: number;
  pixelSize: number;
  shape: number;
  origin: "center" | "pointer";
  revealDuration: number;
  spotlight: number;
  glow: number;
  glowColor: string;
  opacity: number;
  fade: number;
  trigger: PixelCardTrigger;
  clickPulse: boolean;
  intro: boolean;
  introDelay: number;
};

type Pointer = { clientX: number; clientY: number; pointerType?: string };
type Pulse = { x: number; y: number; radius: number; power: number };

const SHAPES: Record<PixelCardShape, number> = { square: 0, circle: 1, diamond: 2 };
const APPEAR = 0.26;
const EXIT = 0.22;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const easeOutBack = (t: number) => {
  const c = 1.9;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

let probe: CanvasRenderingContext2D | null = null;

// farnoudhosseini */ Resolve any CSS colour to RGB through a 1×1 canvas; client only.
function toRgb(color: string): [number, number, number] {
  if (typeof document === "undefined") return [255, 255, 255];

  if (!probe) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) return [255, 255, 255];

  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#fff";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const data = probe.getImageData(0, 0, 1, 1).data;

  return [data[0] ?? 255, data[1] ?? 255, data[2] ?? 255];
}

type EngineOptions = {
  container: HTMLElement;
  canvas: HTMLCanvasElement;
  getSettings: () => Settings;
  reduce: () => boolean;
  onActive: (active: boolean) => void;
  wake: () => void;
};

function createEngine({ container, canvas, getSettings, reduce, onActive, wake }: EngineOptions) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let last = 0;
  let time = 0;
  let visible = true;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let key = "";
  let count = 0;

  let xs = new Float32Array(0);
  let ys = new Float32Array(0);
  let tint = new Uint8Array(0);
  let sizes = new Float32Array(0);
  let phase = new Float32Array(0);
  let rate = new Float32Array(0);
  let jitter = new Float32Array(0);
  let presence = new Float32Array(0);
  let delay = new Float32Array(0);
  let mask = new Float32Array(0);
  let maskKey = "";

  let mode: PixelCardTrigger | "" = "";
  let active = false;
  let changedAt = 0;
  let originX = 0;
  let originY = 0;
  let maxDistance = 1;
  let pointerX = 0;
  let pointerY = 0;
  let spotX = 0;
  let spotY = 0;
  let spotVX = 0;
  let spotVY = 0;
  let spotPower = 0;
  let hovering = false;
  let pulses: Pulse[] = [];
  let dt = 1 / 60;
  let releaseAt = -1;
  let introAt = -1;
  let introStarted = false;
  let glowKey = "";
  let glowRgb: [number, number, number] = [255, 255, 255];

  // farnoudhosseini */ Stagger each pixel's arrival by its distance from the reveal origin.
  function schedule() {
    const settings = getSettings();
    const span = settings.revealDuration / 1000;
    let far = 1;

    for (let i = 0; i < count; i += 1) {
      far = Math.max(far, Math.hypot((xs[i] ?? 0) - originX, (ys[i] ?? 0) - originY));
    }
    maxDistance = far;

    for (let i = 0; i < count; i += 1) {
      const distance = Math.hypot((xs[i] ?? 0) - originX, (ys[i] ?? 0) - originY) / far;
      const jit = jitter[i] ?? 0;
      delay[i] = active ? distance * span * 0.82 + jit * span * 0.18 : (1 - distance) * span * 0.45 + jit * span * 0.1;
    }
  }

  function build() {
    const settings = getSettings();
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const r = Math.min(window.devicePixelRatio || 1, 2);
    const next = [w, h, r, settings.gap, settings.pixelSize, settings.colors.join(",")].join("|");
    if (next === key) return;

    key = next;
    width = w;
    height = h;
    ratio = r;
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);

    const columns = Math.floor((w - 1) / settings.gap) + 1;
    const rows = Math.floor((h - 1) / settings.gap) + 1;
    const offsetX = (w - (columns - 1) * settings.gap) / 2;
    const offsetY = (h - (rows - 1) * settings.gap) / 2;
    const total = columns * rows;
    const previous = presence;

    count = total;
    xs = new Float32Array(total);
    ys = new Float32Array(total);
    tint = new Uint8Array(total);
    sizes = new Float32Array(total);
    phase = new Float32Array(total);
    rate = new Float32Array(total);
    jitter = new Float32Array(total);
    presence = new Float32Array(total);
    delay = new Float32Array(total);

    let i = 0;
    for (let column = 0; column < columns; column += 1) {
      for (let row = 0; row < rows; row += 1) {
        xs[i] = offsetX + column * settings.gap;
        ys[i] = offsetY + row * settings.gap;
        tint[i] = Math.floor(Math.random() * settings.colors.length);
        sizes[i] = settings.pixelSize * (0.25 + Math.random() * 0.75);
        phase[i] = Math.random() * Math.PI * 2;
        rate[i] = 0.55 + Math.random() * 0.9;
        jitter[i] = Math.random();
        if (previous.length) presence[i] = previous[Math.min(i, previous.length - 1)] ?? 0;
        i += 1;
      }
    }

    maxDistance = Math.hypot(w, h);
    schedule();
  }

  function setActive(value: boolean, x?: number, y?: number) {
    if (active === value) return;

    const settings = getSettings();
    active = value;
    changedAt = time;

    if (value) {
      const usePointer = settings.origin === "pointer" && x !== undefined && y !== undefined;
      originX = usePointer ? x : width / 2;
      originY = usePointer ? y : height / 2;
    }

    schedule();
    onActive(value);
    wake();
  }

  const context = ctx;

  function draw(): number {
    const settings = getSettings();
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const reduced = reduce();

    // farnoudhosseini */ The fade mask keeps the middle of the card clear so content stays readable.
    const nextMaskKey = `${count}|${width}|${height}|${settings.fade}`;
    if (maskKey !== nextMaskKey) {
      maskKey = nextMaskKey;
      mask = new Float32Array(count);
      const near = Math.min(width, height) * 0.05;
      const far = Math.min(width, height) * 0.42;

      for (let i = 0; i < count; i += 1) {
        const x = xs[i] ?? 0;
        const y = ys[i] ?? 0;
        const edge = Math.min(x, width - x, y, height - y);
        const t = clamp((edge - near) / (far - near), 0, 1);
        mask[i] = 1 - settings.fade * t * t * t * (t * (t * 6 - 15) + 10);
      }
    }

    let presenceSum = 0;
    const elapsed = time - changedAt;
    const appearStep = dt / APPEAR;
    const exitStep = dt / EXIT;

    for (let i = 0; i < count; i += 1) {
      const current = presence[i] ?? 0;
      const ready = elapsed >= (delay[i] ?? 0) || reduced;
      const target = active ? (ready ? 1 : 0) : ready ? 0 : current;

      if (reduced) presence[i] = target;
      else if (target > current) presence[i] = Math.min(1, current + appearStep);
      else if (target < current) presence[i] = Math.max(0, current - exitStep);

      presenceSum += presence[i] ?? 0;
    }

    const presenceAvg = count ? presenceSum / count : 0;

    if (settings.glow > 0 && presenceAvg > 0.001) {
      if (glowKey !== settings.glowColor) {
        glowKey = settings.glowColor;
        glowRgb = toRgb(settings.glowColor);
      }

      const [r, g, b] = glowRgb;
      const cx = spotPower > 0.01 ? spotX : originX;
      const cy = spotPower > 0.01 ? spotY : originY;
      const reach = Math.max(width, height) * 0.85;
      const gradient = context.createRadialGradient(cx, cy, 0, cx, cy, reach);
      const strength = settings.glow * settings.opacity * 0.32 * Math.min(1, presenceAvg * 1.4);

      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${strength})`);
      gradient.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${strength * 0.35})`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    }

    const spotRadius = Math.min(width, height) * 0.38 + 30;
    const spotStrength = settings.spotlight * spotPower;
    const twinkle = !reduced && smoothstep(0, 100, settings.speed) > 0;
    const frequency = (settings.speed / 35) * 1.35;

    for (let color = 0; color < settings.colors.length; color += 1) {
      context.fillStyle = settings.colors[color] ?? "#fff";

      for (let i = 0; i < count; i += 1) {
        if (tint[i] !== color) continue;

        const p = presence[i] ?? 0;
        if (p <= 0.002) continue;

        const x = xs[i] ?? 0;
        const y = ys[i] ?? 0;
        let size = sizes[i] ?? 0;
        let alpha = 0.5 + p * 0.38;

        if (twinkle) {
          const wave = Math.sin((phase[i] ?? 0) + time * frequency * (rate[i] ?? 1));
          size *= 0.62 + 0.38 * wave;
          alpha += 0.12 * wave + ((jitter[i] ?? 0) > 0.92 ? 0.35 * Math.max(0, wave) : 0);
        }

        size *= easeOutBack(p);
        const flash = p < 1 && active ? Math.sin(p * Math.PI) : 0;
        size *= 1 + flash * 0.9;
        alpha += flash * 0.6;

        if (spotStrength > 0.001) {
          const near = smoothstep(spotRadius, 0, Math.hypot(x - spotX, y - spotY));
          size *= 1 + spotStrength * near * near * 2.4;
          alpha += spotStrength * near * 0.45;
        }

        alpha = Math.min(1, alpha) * (mask[i] ?? 1) * settings.opacity;
        if (alpha <= 0.004) continue;

        for (const pulse of pulses) {
          const band = (Math.hypot(x - pulse.x, y - pulse.y) - pulse.radius) / 26;
          const wave = Math.exp(-band * band) * pulse.power;
          size *= 1 + wave * 1.4;
          alpha = Math.min(1, alpha + wave * 0.5);
        }

        if (size <= 0.05) continue;
        context.globalAlpha = alpha;

        if (settings.shape === 1) {
          context.beginPath();
          context.arc(x, y, size * 0.5, 0, Math.PI * 2);
          context.fill();
        } else if (settings.shape === 2) {
          const half = size * 0.62;
          context.beginPath();
          context.moveTo(x, y - half);
          context.lineTo(x + half, y);
          context.lineTo(x, y + half);
          context.lineTo(x - half, y);
          context.closePath();
          context.fill();
        } else {
          context.fillRect(x - size * 0.5, y - size * 0.5, size, size);
        }
      }
    }

    context.globalAlpha = 1;
    return presenceSum;
  }

  function frame(now: number): boolean {
    const settings = getSettings();
    dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    time += dt;
    build();

    if (introAt >= 0 && time >= introAt) {
      introAt = -1;
      if (!active) {
        setActive(true);
        if (mode !== "always") releaseAt = time + settings.revealDuration / 1000 + 0.7;
      }
    }

    if (releaseAt >= 0 && time >= releaseAt && !hovering && mode !== "always") {
      releaseAt = -1;
      setActive(false);
    }

    const want = hovering && !reduce() ? 1 : 0;
    spotPower += (want - spotPower) * (1 - Math.exp(-(want ? 6 : 3) * dt));

    const stiffness = 120;
    const damping = 2 * Math.sqrt(stiffness) * 0.9;
    spotVX += (stiffness * (pointerX - spotX) - damping * spotVX) * dt;
    spotVY += (stiffness * (pointerY - spotY) - damping * spotVY) * dt;
    spotX += spotVX * dt;
    spotY += spotVY * dt;

    const pulseSpeed = maxDistance / Math.max(0.35, (settings.revealDuration / 1000) * 0.9);
    pulses = pulses.filter((pulse) => {
      pulse.radius += pulseSpeed * dt;
      pulse.power = Math.max(0, 1 - pulse.radius / (maxDistance + 40));
      return pulse.power > 0;
    });

    const sum = draw();
    const settling =
      active ||
      introAt >= 0 ||
      sum > 0 ||
      pulses.length > 0 ||
      spotPower > 0.002 ||
      Math.abs(spotVX) + Math.abs(spotVY) > 0.5;
    const more = settling && visible;

    if (!more) last = 0;
    return more;
  }

  function local(event: Pointer): [number, number] {
    const rect = container.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  }

  function enter(event: Pointer) {
    const [x, y] = local(event);
    hovering = event.pointerType !== "touch";
    pointerX = x;
    pointerY = y;

    if (spotPower < 0.01) {
      spotX = x;
      spotY = y;
      spotVX = 0;
      spotVY = 0;
    }

    if (mode === "hover") {
      releaseAt = -1;
      introAt = -1;
      setActive(true, x, y);
    }
    wake();
  }

  function move(event: Pointer) {
    const [x, y] = local(event);
    pointerX = x;
    pointerY = y;
    wake();
  }

  function leave(event: Pointer) {
    hovering = false;
    if (mode === "hover") {
      if (event.pointerType === "touch") releaseAt = time + 1.2;
      else setActive(false);
    }
    wake();
  }

  function down(event: Pointer) {
    const [x, y] = local(event);

    if (mode === "click") {
      introAt = -1;
      releaseAt = -1;
      setActive(!active, x, y);
    } else if (!active) {
      setActive(true, x, y);
    }

    if (getSettings().clickPulse && !reduce() && active) pulses.push({ x, y, radius: 0, power: 1 });
    wake();
  }

  function outside(target: EventTarget | null) {
    if (mode === "click" && active && !(target instanceof Node && container.contains(target))) {
      setActive(false);
    }
  }

  function toggle() {
    if (mode === "click") setActive(!active);
  }

  function focus() {
    if (mode === "hover") setActive(true);
  }

  function blur() {
    if (mode === "hover" && !hovering) setActive(false);
  }

  function sync() {
    const next = getSettings().trigger;
    if (mode === next) return;

    const previous = mode;
    mode = next;
    if (!previous) return;

    if (next === "always") {
      releaseAt = -1;
      setActive(true);
    } else if (previous === "always" && !hovering) {
      setActive(false);
    }
  }

  function setVisible(value: boolean) {
    visible = value;
    const settings = getSettings();

    if (visible && !introStarted && (settings.trigger === "always" || (settings.intro && !reduce()))) {
      introStarted = true;
      build();
      introAt = time + settings.introDelay / 1000;
    }

    if (visible) wake();
  }

  mode = getSettings().trigger;
  build();
  pointerX = width / 2;
  pointerY = height / 2;
  spotX = pointerX;
  spotY = pointerY;
  originX = width / 2;
  originY = height / 2;

  return { frame, build, sync, setVisible, enter, move, leave, down, outside, toggle, focus, blur };
}

export function PixelCard({
  colors = ["#2b7bff", "#055aff", "#9cc3ff"],
  glowColor = "#055aff",
  gap = 7,
  speed = 30,
  pixelSize = 3,
  shape = "square",
  origin = "center",
  revealDuration = 700,
  spotlight = 0.6,
  glow = 0.4,
  opacity = 0.7,
  fade = 0.85,
  trigger = "hover",
  clickPulse = true,
  intro = true,
  introDelay = 0,
  noFocus = false,
  radius = 24,
  className,
  children,
}: PixelCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);

  const settings: Settings = {
    colors,
    gap: Math.max(2, gap),
    speed: clamp(speed, 0, 100),
    pixelSize: Math.max(0.5, pixelSize),
    shape: SHAPES[shape],
    origin,
    revealDuration: Math.max(50, revealDuration),
    spotlight: clamp(spotlight, 0, 1),
    glow: clamp(glow, 0, 1),
    glowColor,
    opacity: clamp(opacity, 0, 1),
    fade: clamp(fade, 0, 1),
    trigger,
    clickPulse,
    intro,
    introDelay: Math.max(0, introDelay),
  };

  const settingsRef = useRef(settings);
  const reducedRef = useRef(false);
  const engineRef = useRef<ReturnType<typeof createEngine>>(null);
  const rafRef = useRef(0);
  const wakeRef = useRef<() => void>(() => {});

  // farnoudhosseini */ The loop runs only while pixels are moving; idle frames stop themselves.
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedRef.current = query.matches;
    const onQuery = (event: MediaQueryListEvent) => {
      reducedRef.current = event.matches;
    };
    query.addEventListener("change", onQuery);

    const loop = (now: number) => {
      rafRef.current = 0;
      const engine = engineRef.current;
      if (!engine) return;
      if (engine.frame(now)) rafRef.current = requestAnimationFrame(loop);
    };

    const wake = () => {
      if (!rafRef.current) rafRef.current = requestAnimationFrame(loop);
    };
    wakeRef.current = wake;

    const engine = createEngine({
      container: root,
      canvas,
      getSettings: () => settingsRef.current,
      reduce: () => reducedRef.current,
      onActive: setActive,
      wake,
    });
    engineRef.current = engine;
    wake();

    const observer = new ResizeObserver(() => {
      engineRef.current?.build();
      wake();
    });
    observer.observe(root);

    const intersection = new IntersectionObserver((entries) => {
      engineRef.current?.setVisible(entries.some((entry) => entry.isIntersecting));
    });
    intersection.observe(root);

    const onEnter = (event: PointerEvent) => engineRef.current?.enter(event);
    const onMove = (event: PointerEvent) => engineRef.current?.move(event);
    const onLeave = (event: PointerEvent) => engineRef.current?.leave(event);
    const onDown = (event: PointerEvent) => engineRef.current?.down(event);
    const onAnyDown = (event: PointerEvent) => engineRef.current?.outside(event.target);

    const onKey = (event: KeyboardEvent) => {
      if (settingsRef.current.trigger !== "click" || event.target !== root) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      engineRef.current?.toggle();
    };

    const within = (event: FocusEvent) =>
      Boolean(event.relatedTarget instanceof Node && root.contains(event.relatedTarget));
    const onFocusIn = (event: FocusEvent) => {
      if (noFocus || within(event)) return;
      engineRef.current?.focus();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (noFocus || within(event)) return;
      engineRef.current?.blur();
    };

    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerdown", onAnyDown);
    root.addEventListener("keydown", onKey);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);

    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      observer.disconnect();
      intersection.disconnect();
      query.removeEventListener("change", onQuery);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerdown", onAnyDown);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      engineRef.current = null;
    };
  }, [noFocus]);

  // farnoudhosseini */ Prop changes land in the ref first, then the engine is nudged to redraw.
  useEffect(() => {
    settingsRef.current = settings;
    engineRef.current?.sync();
    wakeRef.current();
  });

  return (
    <div
      ref={rootRef}
      data-active={active ? "true" : undefined}
      role={trigger === "click" ? "button" : undefined}
      aria-pressed={trigger === "click" ? active : undefined}
      tabIndex={noFocus ? -1 : 0}
      style={{ "--pixel-card-radius": `${radius}px` } as React.CSSProperties}
      className={cn("pixel-card", className)}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pixel-card-canvas" />
      <div className="relative z-[1] grid size-full place-items-center">{children}</div>
    </div>
  );
}
