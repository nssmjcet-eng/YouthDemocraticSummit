import {useEffect,useRef,useState} from "react";
interface Particle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  density: number;
}

export function ChamberSignature() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isTouchOrReduced, setIsTouchOrReduced] = useState(false);

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || isReduced) {
      setIsTouchOrReduced(true);
      return;
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: Particle[] = [];
    let animationFrameId: number;
    let isVisible = false;
    let width = 0;
    let height = 0;

    // Zoom-out depth scale on pointer movement
    let currentScale = 1.0;
    let targetScale = 1.0;

    const mouse = {
      x: -1000,
      y: -1000,
      radius: 95,
      isActive: false,
    };

    const getLetterColor = (relX:number) => relX < .48 ? "#efd9a8" : "#d5ac79";

    const initParticles = () => {
      const rect = container.getBoundingClientRect();
      width = Math.floor(rect.width);
      height = Math.max(88, Math.min(270, Math.floor(width * 0.20)));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(dpr, dpr);

      // Render text on offscreen buffer
      const offscreen = document.createElement("canvas");
      offscreen.width = width;
      offscreen.height = height;
      const offCtx = offscreen.getContext("2d");
      if (!offCtx) return;

      const fontSize = Math.floor(width * 0.19);
      offCtx.font = `bold ${fontSize}px Georgia, serif`;
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.fillStyle = "#ffffff";
      offCtx.fillText("YDS 2026", width / 2, height / 2, width*.96);

      const imgData = offCtx.getImageData(0, 0, width, height);
      const data = imgData.data;

      particles = [];
      const step = width < 768 ? 4 : 5;

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const index = (y * width + x) * 4;
          const alpha = data[index + 3];

          if (alpha !== undefined && alpha > 128) {
            const relX = x / width;
            const color = getLetterColor(relX);
            particles.push({
              x: Math.random()*width,
              y: height*(.78+Math.random()*.2),
              originX: x,
              originY: y,
              vx: (Math.random() - 0.5) * 0.5,
              vy: (Math.random() - 0.5) * 0.5,
              size: Math.random() * 1.5 + 1.2,
              color,
              density: Math.random() * 20 + 8,
            });
          }
        }
      }
    };

    const animate = () => {
      if (!isVisible) return;

      ctx.clearRect(0, 0, width, height);

      // Smooth zoom-out depth lerp
      currentScale += (targetScale - currentScale) * 0.08;

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(currentScale, currentScale);
      ctx.translate(-width / 2, -height / 2);

      const pLen = particles.length;
      for (let i = 0; i < pLen; i++) {
        const p = particles[i];
        if (!p) continue;

        // Physics: distance to mouse
        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < mouse.radius && mouse.isActive) {
          const force = (mouse.radius - dist) / mouse.radius;
          const angle = Math.atan2(dy, dx);
          const pushX = Math.cos(angle) * force * p.density * 0.6;
          const pushY = Math.sin(angle) * force * p.density * 0.6;
          p.vx -= pushX;
          p.vy -= pushY;
        }

        // Return force to origin (spring + damp)
        const homeDx = p.originX - p.x;
        const homeDy = p.originY - p.y;
        p.vx += homeDx * 0.018;
        p.vy += homeDy * 0.018;

        p.vx *= 0.84;
        p.vy *= 0.84;

        p.x += p.vx;
        p.y += p.vy;

        // Render particle
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(animate);
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.isActive = true;

      // Cursor-driven subtle zoom-out depth effect
      targetScale = 0.94;
    };

    const onMouseLeave = () => {
      mouse.isActive = false;
      mouse.x = -1000;
      mouse.y = -1000;
      targetScale = 1.0;
    };

    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseleave", onMouseLeave);

    // Pause rendering when offscreen
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) {
          if (!particles.length) initParticles();
          cancelAnimationFrame(animationFrameId);
          animationFrameId = requestAnimationFrame(animate);
        } else {
          cancelAnimationFrame(animationFrameId);
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(container);

    let resizeTimer: number;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        initParticles();
      }, 150);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      clearTimeout(resizeTimer);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return <div ref={containerRef} className="closing-signature" role="img" aria-label="YDS 2026">
    {isTouchOrReduced ? <span>YDS <i>2026</i></span> : <canvas ref={canvasRef} style={{display:"block",width:"100%",minHeight:"80px"}}/>}
  </div>;
}
