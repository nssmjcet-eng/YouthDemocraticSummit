import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Layers } from "lucide-react";
import "./portrait-collection.css";

type Page = { id: string; portrait: ReactNode };
type Phase = "idle" | "slowing" | "flying" | "open";
type Gesture = {
  id: number;
  x: number;
  y: number;
  angle: number;
  lastX: number;
  lastTime: number;
  degreesPerPixel: number;
  dragged: boolean;
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function PortraitCollection({ pages, children }: { pages: Page[]; children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const stage = useRef<HTMLButtonElement>(null);
  const rotor = useRef<HTMLSpanElement>(null);
  const origin = useRef<HTMLSpanElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const motion = useRef({
    yaw: -32,
    drag: 0,
    velocity: 0,
    aimY: 0,
    pan: 0,
    pitch: 0,
    time: 0,
  });
  const gesture = useRef<Gesture | null>(null);
  const ignoreClick = useRef(false);
  const restoreFocus = useRef(false);
  const ids = JSON.stringify(pages.map((page) => page.id));

  useEffect(() => {
    const button = stage.current;
    if (!button) return;
    let intersecting = false;
    const sync = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = !!entry?.isIntersecting;
      sync();
    });
    observer.observe(button);
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReduced(preference.matches);
    syncPreference();
    preference.addEventListener("change", syncPreference);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    if (!visible || reduced || phase !== "idle") return;
    const button = stage.current;
    if (!button) return;
    let previousX: number | null = null;
    let diameter = 1;
    const measure = () => {
      diameter = (button.querySelector<HTMLElement>(".collection-leaf")?.offsetWidth ?? 180) * 2;
      previousX = null;
    };
    const resize = new ResizeObserver(measure);
    resize.observe(button);
    measure();
    function aim(event: globalThis.PointerEvent) {
      if (event.pointerType !== "mouse" || gesture.current) return;
      // Integrate movement instead of clamping the ring to a fixed viewing angle.
      // Crossing one diameter turns the folio once. A new drag starts at that angle.
      const x = clamp(event.clientX - window.innerWidth / 2, -diameter / 2, diameter / 2);
      if (previousX !== null) motion.current.drag += ((x - previousX) * 360) / diameter;
      previousX = x;
      motion.current.aimY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1) * 16;
    }
    function center() {
      previousX = null;
      motion.current.aimY = 0;
    }
    button.addEventListener("pointerdown", center);
    window.addEventListener("pointermove", aim, { passive: true });
    document.addEventListener("pointerleave", center);
    return () => {
      resize.disconnect();
      button.removeEventListener("pointerdown", center);
      window.removeEventListener("pointermove", aim);
      document.removeEventListener("pointerleave", center);
    };
  }, [visible, reduced, phase]);

  useLayoutEffect(() => {
    if (phase !== "idle" && phase !== "slowing") return;
    const rig = rotor.current;
    if (!rig) return;
    const m = motion.current;
    let frame = 0,
      last = performance.now(),
      elapsed = 0;
    function draw(now: number) {
      const dt = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      elapsed += dt;
      const speed = phase === "slowing" ? Math.max(0, 1 - elapsed / 0.48) : 1;
      const glide = 1 - Math.exp(-(gesture.current?.dragged ? 22 : 9) * dt * speed);
      if (!gesture.current) {
        m.drag += m.velocity * dt * speed;
        m.velocity *= Math.exp(-5.5 * dt);
      }
      m.time += dt * speed;
      m.yaw += dt * speed * (gesture.current?.dragged ? 0 : 24);
      m.pan += (m.drag - m.pan) * glide;
      m.pitch += (m.aimY - m.pitch) * glide;
      rig!.style.transform = `perspective(1000px) translateY(${4 * Math.sin(m.time * 0.8)}px) rotateZ(${-8 + m.pitch * 0.18}deg) rotateX(${-22 + m.pitch}deg) rotateY(${m.yaw + m.pan}deg)`;
      if (phase === "slowing" && (elapsed >= 0.48 || !visible || reduced)) {
        setPhase(reduced ? "open" : "flying");
      } else if (visible && !reduced) {
        frame = requestAnimationFrame(draw);
      }
    }
    draw(last);
    return () => cancelAnimationFrame(frame);
  }, [phase, visible, reduced]);

  useLayoutEffect(() => {
    const rig = rotor.current,
      grid = wall.current;
    if (phase !== "flying" || !grid || !origin.current || !rig) return;
    const finish = () => setPhase("open");
    if (reduced || document.hidden) {
      finish();
      return;
    }
    const center = origin.current.getBoundingClientRect();
    const camera = new DOMMatrix(getComputedStyle(rig).transform);
    const targets = new Map(
      Array.from(
        grid.querySelectorAll<HTMLElement>(".organiser-card-item"),
        (card) => [card.dataset["memberId"], card] as const,
      ),
    );
    const leaves = Array.from(rig.querySelectorAll<HTMLElement>(".collection-leaf"));
    // Read all geometry before writing. Re-rasterize each moving print at its destination
    // size, then invert that size change so the first frame is the exact frozen 3D pose.
    const moves = leaves.flatMap((leaf, index) => {
      const card = targets.get(leaf.dataset["memberId"]);
      const image = card?.querySelector(".delegate-image");
      if (!card || !image) return [];
      const target = image.getBoundingClientRect();
      const matrix = camera.multiply(new DOMMatrix(getComputedStyle(leaf).transform));
      // A back-facing print shows an upright second face. Fly that face forward.
      if (matrix.m33 < 0) matrix.rotateAxisAngleSelf(0, 1, 0, 180);
      const scale = leaf.offsetWidth / target.width;
      const start = matrix.scale(scale, leaf.offsetHeight / target.height);
      const dx = target.left + target.width / 2 - center.left;
      const dy = target.top + target.height / 2 - center.top;
      return [{ leaf, card, target, start, scale, dx, dy, index }];
    });
    rig.style.transform = "none";
    let active = true;
    const flights: Animation[] = [];
    const jobs = moves.map(async ({ leaf, card, target, start, scale, dx, dy, index }) => {
      leaf.style.width = `${target.width}px`;
      leaf.style.height = `${target.height}px`;
      leaf.style.left = `${-target.width / 2}px`;
      leaf.style.top = `${-target.height / 2}px`;
      const direction = Math.atan2(start.m42 - 1, start.m41 || 1);
      const fan = Math.min(target.width * 0.54, 145);
      const animation = leaf.animate(
        [
          { transform: start.toString(), offset: 0, easing: "cubic-bezier(.35,0,.65,1)" },
          {
            transform: `translate3d(${Math.cos(direction) * fan + dx * 0.08}px,${Math.sin(direction) * fan * 0.44 - 10}px,0) rotateY(${Math.cos(direction) * 19}deg) rotateZ(${Math.sin(direction) * 9}deg) scale(${scale})`,
            offset: 0.3,
            easing: "cubic-bezier(.30,.02,.16,1)",
          },
          { transform: `translate(${dx}px,${dy}px)`, offset: 1 },
        ],
        { duration: 1160, delay: (170 * index) / Math.max(1, moves.length - 1), fill: "both" },
      );
      flights.push(animation);
      await animation.finished;
      if (active) {
        card.dataset["landed"] = "true";
        leaf.style.visibility = "hidden";
      }
    });
    void Promise.allSettled(jobs).then(() => {
      if (active) finish();
    });
    const bounds = grid.getBoundingClientRect();
    const resize = new ResizeObserver(([entry]) => {
      if (
        entry &&
        (Math.abs(entry.contentRect.width - bounds.width) > 1 ||
          Math.abs(entry.contentRect.height - bounds.height) > 1)
      )
        finish();
    });
    resize.observe(grid);
    const onVisibility = () => {
      if (document.hidden) finish();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      flights.forEach((animation) => animation.cancel());
      resize.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase, reduced, ids]);

  useLayoutEffect(() => {
    if (phase === "open" && restoreFocus.current && document.activeElement === document.body) {
      wall.current
        ?.querySelector<HTMLButtonElement>(".delegate-print")
        ?.focus({ preventScroll: true });
    }
  }, [phase]);

  function beginDrag(event: PointerEvent<HTMLButtonElement>) {
    if (phase !== "idle" || reduced || event.button !== 0 || !event.isPrimary) return;
    ignoreClick.current = false;
    motion.current.velocity = 0;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      angle: motion.current.drag,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      degreesPerPixel:
        360 /
        (2 *
          (event.currentTarget.querySelector<HTMLElement>(".collection-leaf")?.offsetWidth ?? 180)),
      dragged: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function drag(event: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    const dx = event.clientX - g.x;
    if (!g.dragged && (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(event.clientY - g.y))) return;
    g.dragged = true;
    ignoreClick.current = true;
    event.currentTarget.dataset["dragging"] = "true";
    const sensitivity = g.degreesPerPixel;
    motion.current.drag = g.angle + dx * sensitivity;
    motion.current.velocity = clamp(
      ((event.clientX - g.lastX) * sensitivity * 1000) / Math.max(8, event.timeStamp - g.lastTime),
      -220,
      220,
    );
    g.lastX = event.clientX;
    g.lastTime = event.timeStamp;
  }
  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    if (event.type === "pointercancel" || event.timeStamp - g.lastTime > 90)
      motion.current.velocity = 0;
    gesture.current = null;
    delete event.currentTarget.dataset["dragging"];
  }

  return (
    <div
      className="portrait-collection"
      data-phase={phase}
      data-moving={visible && !reduced && phase === "idle"}
    >
      <div className="collection-layout">
        {phase !== "open" && (
          <button
            ref={stage}
            className="collection-stage"
            type="button"
            aria-controls="committee-profiles"
            aria-label="Tap to meet the team"
            aria-disabled={phase !== "idle"}
            onPointerDown={beginDrag}
            onPointerMove={drag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onClick={(event) => {
              if (phase !== "idle" || (event.detail !== 0 && ignoreClick.current)) return;
              restoreFocus.current = event.detail === 0;
              setPhase(matchMedia("(prefers-reduced-motion: reduce)").matches ? "open" : "slowing");
            }}
          >
            <span ref={origin} className="collection-origin" aria-hidden="true">
              <span className="collection-rotor" ref={rotor}>
                {pages.map((page, i) => (
                  <span
                    key={page.id}
                    data-member-id={page.id}
                    className="collection-leaf"
                    style={
                      {
                        "--azimuth": `${(i * 360) / pages.length}deg`,
                        animationDelay: `${(-i * 7) / pages.length}s`,
                      } as React.CSSProperties
                    }
                  >
                    <span className="collection-face">{page.portrait}</span>
                    <span className="collection-reverse">{page.portrait}</span>
                  </span>
                ))}
              </span>
            </span>
            <span className="collection-controls">
              <span className="collection-drag-hint">Drag to rotate</span>
              <span className="collection-action">
                <Layers size={16} aria-hidden="true" />
                Tap to meet the team
              </span>
            </span>
          </button>
        )}
        <div
          id="committee-profiles"
          ref={wall}
          hidden={phase === "idle" || phase === "slowing"}
          inert={phase !== "open"}
        >
          {children}
        </div>
      </div>
      <span role="status" className="sr-only">
        {phase === "open" ? "Committee profiles are open." : ""}
      </span>
    </div>
  );
}
