import { useEffect, useRef } from "react";

type Grain = {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
};

export function ParticleWordmark() {
  const surface = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = surface.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let grains: Grain[] = [];
    let visible = false,
      frame = 0,
      width = 0,
      height = 0;
    let pointerX = -10000,
      pointerY = -10000,
      previous = 0;
    let ink: CanvasGradient;
    function rebuild() {
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(devicePixelRatio, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mask = document.createElement("canvas");
      mask.width = width;
      mask.height = height;
      const pen = mask.getContext("2d", { willReadFrequently: true });
      if (!pen) return;
      const label = "YDS ’26";
      pen.font = "900 100px Arial, sans-serif";
      const size = Math.min(((width * 0.985) / pen.measureText(label).width) * 100, height * 1.25);
      pen.font = `900 ${size}px Arial, sans-serif`;
      const metrics = pen.measureText(label);
      pen.fillText(
        label,
        (width - metrics.width) / 2,
        (height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2,
      );
      const pixels = pen.getImageData(0, 0, width, height).data;
      const step = Math.max(1.65, width / 425);
      grains = [];
      for (let y = 0; y < height; y += step)
        for (let x = 0; x < width; x += step) {
          const hx = x + Math.random() * step * 0.75,
            hy = y + Math.random() * step * 0.75;
          if (
            (pixels[(Math.floor(hy) * width + Math.floor(hx)) * 4 + 3] ?? 0) < 140 ||
            hx >= width ||
            hy >= height
          )
            continue;
          grains.push({
            homeX: hx,
            homeY: hy,
            x: hx + (Math.random() - 0.5) * width * 0.22,
            y: hy + (Math.random() - 0.5) * height * 1.9,
            vx: 0,
            vy: 0,
            size: step * (0.6 + Math.random() * 0.44),
          });
        }
      ink = ctx!.createLinearGradient(0, 0, width, 0);
      ink.addColorStop(0, "#ef8050");
      ink.addColorStop(0.4, "#edbf81");
      ink.addColorStop(0.76, "#c9d1aa");
      ink.addColorStop(1, "#8fbda9");
      canvas!.dataset["ready"] = "true";
      schedule();
    }
    function draw(time: number) {
      frame = 0;
      if (!visible || document.hidden || !width || !ink) return;
      const dt = Math.min(2.3, Math.max(0.35, (time - previous) / 16.67));
      previous = time;
      const radius = Math.max(40, width * 0.072);
      let moving = false;
      ctx!.clearRect(0, 0, width, height);
      ctx!.fillStyle = ink;
      for (const p of grains) {
        const dx = p.homeX - pointerX,
          dy = p.homeY - pointerY;
        const distance = Math.hypot(dx, dy);
        const push = reduce.matches ? 0 : Math.max(0, 1 - distance / radius) ** 2 * radius;
        const targetX = p.homeX + (dx / Math.max(1, distance)) * push;
        const targetY = p.homeY + (dy / Math.max(1, distance)) * push;
        if (reduce.matches) {
          p.x = p.homeX;
          p.y = p.homeY;
          p.vx = 0;
          p.vy = 0;
        } else {
          p.vx = (p.vx + (targetX - p.x) * 0.075 * dt) * 0.72 ** dt;
          p.vy = (p.vy + (targetY - p.y) * 0.075 * dt) * 0.72 ** dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          moving ||=
            Math.abs(targetX - p.x) + Math.abs(targetY - p.y) + Math.abs(p.vx) + Math.abs(p.vy) >
            0.18;
        }
        ctx!.fillRect(p.x, p.y, p.size, p.size);
      }
      if (moving) schedule();
    }
    function schedule() {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    }
    function point(e: PointerEvent) {
      const r = canvas!.getBoundingClientRect();
      pointerX = e.clientX - r.left;
      pointerY = e.clientY - r.top;
      schedule();
    }
    function release() {
      pointerX = -10000;
      pointerY = -10000;
      schedule();
    }
    const resize = new ResizeObserver(rebuild);
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      schedule();
    });
    observer.observe(canvas);
    canvas.addEventListener("pointermove", point);
    canvas.addEventListener("pointerdown", point);
    canvas.addEventListener("pointerleave", release);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    reduce.addEventListener("change", rebuild);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      canvas.removeEventListener("pointermove", point);
      canvas.removeEventListener("pointerdown", point);
      canvas.removeEventListener("pointerleave", release);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      reduce.removeEventListener("change", rebuild);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);
  return (
    <div className="closing-mark" role="img" aria-label="YDS ’26">
      <span aria-hidden="true">YDS ’26</span>
      <canvas ref={surface} aria-hidden="true" />
    </div>
  );
}
