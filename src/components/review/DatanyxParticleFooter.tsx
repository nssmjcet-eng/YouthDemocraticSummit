import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { YDS_CONFIG } from "@/config/yds";
import { KineticText } from "./KineticText";
import "./datanyx-footer.css";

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

export function DatanyxParticleFooter() {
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

    // Color palette inspired by Datanyx spectrum tailored to YDS parliamentary gold & ember
    const getLetterColor = (relX: number) => {
      if (relX < 0.22) return "#f97316"; // Y - Ember Orange
      if (relX < 0.44) return "#f59e0b"; // D - Amber Gold
      if (relX < 0.64) return "#eab308"; // S - Warm Saffron
      if (relX < 0.76) return "#ec4899"; // ' - Rose Pink
      if (relX < 0.88) return "#a855f7"; // 2 - Purple Glow
      return "#38bdf8";                  // 6 - Electric Cyan Blue
    };

    const initParticles = () => {
      const rect = container.getBoundingClientRect();
      width = Math.floor(rect.width);
      height = Math.max(200, Math.min(360, Math.floor(width * 0.24)));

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

      const fontSize = Math.floor(width * 0.175);
      offCtx.font = `900 ${fontSize}px 'Poppins', -apple-system, sans-serif`;
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.fillStyle = "#ffffff";
      offCtx.fillText("YDS '26", width / 2, height / 2 + 10);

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
              x: x + (Math.random() - 0.5) * 8,
              y: y + (Math.random() - 0.5) * 8,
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
        p.vx += homeDx * 0.07;
        p.vy += homeDy * 0.07;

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
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return (
    <footer className="datanyx-footer-wrap" id="site-footer">
      <div className="summit-width datanyx-footer-container">
        {/* Top Statement & Identity Row */}
        <div className="datanyx-footer-top">
          <div className="datanyx-footer-headline-block">
            <span className="datanyx-footer-tag">Youth Parliament · NSS MJCET</span>
            <h2 className="datanyx-footer-claim">
              <KineticText>Take your seat in the House.</KineticText>
              <br />
              <em><KineticText>Find your voice in Parliament.</KineticText></em>
            </h2>
            <p className="datanyx-footer-desc">
              Youth Democratic Summit is an ambitious national parliamentary simulation organized by
              the National Service Scheme (NSS) chapter of Muffakham Jah College of Engineering and
              Technology, Hyderabad.
            </p>

            {/* Datanyx-style prominent Developer credit link */}
            <div className="datanyx-team-credit-row">
              <Link to="/developers" className="datanyx-ft-team">
                <span className="ft-team-label">Code and design</span>
                <span className="ft-team-arrow">→</span>
                <span className="ft-team-name">YDS'26 DEV team</span>
              </Link>
            </div>
          </div>

          <div className="datanyx-footer-nav-grid">
            <div className="datanyx-footer-col">
              <span className="datanyx-col-title">01 // SUMMIT</span>
              <ul className="datanyx-col-links">
                <li><Link to="/">Home</Link></li>
                <li><Link to="/structure">Structure & Houses</Link></li>
                <li><Link to="/parties">Parliamentary Parties</Link></li>
                <li><Link to="/register">Team Registration</Link></li>
                <li><Link to="/results">Results & Allotments</Link></li>
              </ul>
            </div>

            <div className="datanyx-footer-col">
              <span className="datanyx-col-title">02 // LEADERSHIP</span>
              <ul className="datanyx-col-links">
                <li><Link to="/organisers">Organising Committee</Link></li>
                <li>
                  <a href="https://nssmjcet.org" target="_blank" rel="noreferrer">
                    NSS MJCET Official <ArrowUpRight size={13} className="inline-icon" />
                  </a>
                </li>
                <li>
                  <a href="https://mjcollege.ac.in" target="_blank" rel="noreferrer">
                    MJCET Campus <ArrowUpRight size={13} className="inline-icon" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="datanyx-footer-col">
              <span className="datanyx-col-title">03 // CONTACT</span>
              <ul className="datanyx-col-links">
                <li>
                  <a href="mailto:nssmjcet@mjcollege.ac.in">
                    nssmjcet@mjcollege.ac.in
                  </a>
                </li>
                <li>
                  <a href={YDS_CONFIG.instagramUrl} target="_blank" rel="noreferrer">
                    Instagram @yds_nssmjcet <ArrowUpRight size={13} className="inline-icon" />
                  </a>
                </li>
                <li className="datanyx-venue-line">
                  Mount Pleasant, Road No. 3<br />
                  Banjara Hills, Hyderabad — 500034
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Ash-like Particle Oversized Wordmark */}
        <div
          ref={containerRef}
          className="datanyx-wordmark-container"
          data-cursor="particle"
          aria-label="YDS '26"
        >
          {isTouchOrReduced ? (
            <div className="datanyx-wordmark-static" aria-hidden="true">
              <span className="char-y">Y</span>
              <span className="char-d">D</span>
              <span className="char-s">S</span>
              <span className="char-quote">'</span>
              <span className="char-2">2</span>
              <span className="char-6">6</span>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="datanyx-particle-canvas"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Bottom Bar: Credits & Back to top */}
        <div className="datanyx-footer-bottom">
          <div className="datanyx-bottom-left">
            <span>© 2026 Youth Democratic Summit. Presented by NSS MJCET.</span>
            <span className="datanyx-dev-credit">
              Designed & built with parliamentary precision.
            </span>
          </div>
          <div className="datanyx-bottom-right">
            <a href="#site-top" className="datanyx-back-to-top">
              Back to top ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
