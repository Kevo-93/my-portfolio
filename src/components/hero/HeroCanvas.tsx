"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

import { fragmentShader, vertexShader } from "./hero-shader";

type HeroCanvasProps = {
  /** id of the element that marks where the glass object should sit */
  anchorId: string;
};

/** Stop rendering after this long without mouse, touch, scroll or key input */
const IDLE_AFTER_MS = 9000;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("[HeroCanvas] shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Renders the flowing light + glass object behind the hero.
 *
 * Performance safeguards:
 * - starts only when the browser is idle (never competes with the first paint)
 * - renders below native resolution (the light is soft anyway)
 * - pauses when the hero is off-screen, the tab is hidden or the user is idle
 * - lower quality and 30 fps on touch devices
 * - one still frame with "reduce motion"
 * - no WebGL → nothing happens and the CSS gradient behind stays visible
 */
export default function HeroCanvas({ anchorId }: HeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.parentElement;
    if (!canvas || !section) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const start = () => {
      if (disposed) return;
      cleanup = init(
        canvas,
        section,
        anchorId,
        () => setReady(true),
        () => setReady(false),
      );
    };

    // Wait until the browser has finished the important work (text, layout).
    // Safari has no requestIdleCallback → short timeout instead.
    const supportsIdle = typeof window.requestIdleCallback === "function";
    const handle = supportsIdle
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : window.setTimeout(start, 300);

    return () => {
      disposed = true;
      if (supportsIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      cleanup?.();
    };
  }, [anchorId]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 h-full w-full transition-opacity duration-[1400ms] ease-out",
        ready ? "opacity-100" : "opacity-0",
      )}
    />
  );
}

/** Sets up WebGL and the render loop. Returns a cleanup function. */
function init(
  canvas: HTMLCanvasElement,
  section: HTMLElement,
  anchorId: string,
  onReady: () => void,
  onLost: () => void,
): (() => void) | undefined {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: "default",
  });
  if (!gl) return undefined;

  const vs = compile(gl, gl.VERTEX_SHADER, vertexShader);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
  if (!vs || !fs) return undefined;

  const program = gl.createProgram();
  if (!program) return undefined;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("[HeroCanvas] link error:", gl.getProgramInfoLog(program));
    return undefined;
  }
  gl.useProgram(program);

  // One triangle that covers the whole screen
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uResolution = gl.getUniformLocation(program, "uResolution");
  const uTime = gl.getUniformLocation(program, "uTime");
  const uPointer = gl.getUniformLocation(program, "uPointer");
  const uObject = gl.getUniformLocation(program, "uObject");
  const uSteps = gl.getUniformLocation(program, "uSteps");

  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const maxFps = isTouch ? 30 : 60;
  // Render below native resolution: the effect is soft, the GPU saves a lot
  const renderScale = Math.min(window.devicePixelRatio || 1, 1.5) * (isTouch ? 0.6 : 0.75);
  gl.uniform1f(uSteps, isTouch ? 40 : 64);

  const size = { width: 1, height: 1, scale: 1 };
  const object = { x: 0, y: 0, radius: 1 };
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  const measure = () => {
    const rect = section.getBoundingClientRect();
    size.scale = renderScale;
    size.width = Math.max(1, Math.round(rect.width * renderScale));
    size.height = Math.max(1, Math.round(rect.height * renderScale));
    canvas.width = size.width;
    canvas.height = size.height;
    gl.viewport(0, 0, size.width, size.height);
    gl.uniform2f(uResolution, size.width, size.height);

    const anchor = document.getElementById(anchorId);
    if (anchor) {
      const a = anchor.getBoundingClientRect();
      object.x = (a.left - rect.left + a.width / 2) * renderScale;
      // WebGL's y axis points up
      object.y = (rect.bottom - (a.top + a.height / 2)) * renderScale;
      object.radius = (Math.min(a.width, a.height) / 2) * 0.82 * renderScale;
    }
    gl.uniform3f(uObject, object.x, object.y, object.radius);

    // Resting light position: above-left of the object
    if (pointer.targetX === 0 && pointer.targetY === 0) {
      pointer.targetX = pointer.x = object.x - object.radius * 0.6;
      pointer.targetY = pointer.y = object.y + object.radius * 0.9;
    }
  };

  // ---------------------------------------------------------- render loop
  let frame = 0;
  let running = false;
  let lastFrame = 0;
  let elapsed = 0;
  let lastInput = performance.now();
  let visible = true;
  let firstFrameDrawn = false;

  const draw = () => {
    if (isTouch) {
      // No mouse on phones: the light slowly circles the object instead
      pointer.targetX = object.x + Math.cos(elapsed * 0.25) * object.radius * 1.4;
      pointer.targetY = object.y + Math.sin(elapsed * 0.25) * object.radius * 1.1;
    }
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;
    gl.uniform2f(uPointer, pointer.x, pointer.y);
    gl.uniform1f(uTime, elapsed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!firstFrameDrawn) {
      firstFrameDrawn = true;
      onReady();
    }
  };

  const tick = (now: number) => {
    if (!running) return;
    frame = requestAnimationFrame(tick);

    const delta = now - lastFrame;
    if (delta < 1000 / maxFps - 1) return;
    lastFrame = now;
    elapsed += Math.min(delta, 50) / 1000;

    draw();

    if (now - lastInput > IDLE_AFTER_MS) stop();
  };

  const play = () => {
    if (running || reducedMotion || !visible || document.hidden) return;
    running = true;
    lastFrame = performance.now();
    frame = requestAnimationFrame(tick);
  };

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
  }

  // ---------------------------------------------------------- input
  const handlePointer = (event: PointerEvent) => {
    lastInput = performance.now();
    if (event.pointerType === "mouse") {
      const rect = section.getBoundingClientRect();
      pointer.targetX = (event.clientX - rect.left) * size.scale;
      pointer.targetY = (rect.bottom - event.clientY) * size.scale;
    }
    play();
  };
  const wake = () => {
    lastInput = performance.now();
    play();
  };

  const resizeObserver = new ResizeObserver(() => {
    measure();
    if (!running) draw();
  });
  resizeObserver.observe(section);

  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible) play();
    else stop();
  });
  intersectionObserver.observe(section);

  const handleVisibility = () => (document.hidden ? stop() : wake());
  const handleContextLost = (event: Event) => {
    event.preventDefault();
    stop();
    onLost();
  };

  window.addEventListener("pointermove", handlePointer, { passive: true });
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("keydown", wake);
  window.addEventListener("touchstart", wake, { passive: true });
  document.addEventListener("visibilitychange", handleVisibility);
  canvas.addEventListener("webglcontextlost", handleContextLost);

  measure();
  if (reducedMotion) {
    // One calm still frame, no animation
    elapsed = 14;
    draw();
  } else {
    draw();
    play();
  }

  return () => {
    stop();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    window.removeEventListener("pointermove", handlePointer);
    window.removeEventListener("scroll", wake);
    window.removeEventListener("keydown", wake);
    window.removeEventListener("touchstart", wake);
    document.removeEventListener("visibilitychange", handleVisibility);
    canvas.removeEventListener("webglcontextlost", handleContextLost);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteBuffer(buffer);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
