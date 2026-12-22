import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./cursor.css";

export function CustomCursor() {
  const [mounted, setMounted] = useState(false);
  const disc = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    const el = disc.current;
    if (!el) return;
    const media = matchMedia(
      "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let frame = 0;
    let x = 0,
      y = 0,
      destX = 0,
      destY = 0;
    function hide() {
      if (el!.hidden && !frame) return;
      document.documentElement.classList.remove("has-summit-cursor");
      el!.hidden = true;
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function paint() {
      x += (destX - x) * 0.58;
      y += (destY - y) * 0.58;
      el!.style.transform = `translate3d(${x}px,${y}px,0)`;
      frame = Math.abs(destX - x) + Math.abs(destY - y) > 0.15 ? requestAnimationFrame(paint) : 0;
    }
    function move(event: PointerEvent) {
      const target = event.target;
      if (
        !media.matches ||
        event.pointerType !== "mouse" ||
        !(target instanceof Element) ||
        !target.closest(".summit-home, .summit-shell") ||
        target.closest(
          ".portrait-collection,dialog[open],input,textarea,select,[contenteditable=true]",
        )
      ) {
        hide();
        return;
      }
      destX = event.clientX;
      destY = event.clientY;
      if (el!.hidden) {
        x = destX;
        y = destY;
        el!.hidden = false;
        document.documentElement.classList.add("has-summit-cursor");
      }
      el!.classList.toggle(
        "expanded",
        !!target.closest("a,button,summary,h1,h2,h3,.kinetic-type,[data-lens]"),
      );
      if (!frame) frame = requestAnimationFrame(paint);
    }
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    window.addEventListener("keydown", hide);
    media.addEventListener("change", hide);
    return () => {
      hide();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      window.removeEventListener("keydown", hide);
      media.removeEventListener("change", hide);
    };
  }, [mounted]);
  return mounted
    ? createPortal(
        <div ref={disc} className="summit-cursor" hidden aria-hidden="true">
          <i />
        </div>,
        document.body,
      )
    : null;
}
