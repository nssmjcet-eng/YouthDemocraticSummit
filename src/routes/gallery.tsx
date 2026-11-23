import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import exterior from "@/assets/parliament-exterior.jpg";
import entrance from "@/assets/parliament-entrance.jpg";
import vestibule from "@/assets/parliament-vestibule.jpg";
import chamber from "@/assets/parliament-chamber.jpg";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import "@/components/review/community.css";

export const Route = createFileRoute("/gallery")({
  head: () => ({ meta: [{ title: "Gallery | Youth Democratic Summit" }] }),
  component: Gallery,
});

const artwork = [
  { src: exterior, width: 1920, height: 1088, title: "The ceremonial approach" },
  { src: entrance, width: 1920, height: 1088, title: "The Parliament doors" },
  { src: vestibule, width: 1280, height: 1536, title: "The vestibule" },
  { src: chamber, width: 1920, height: 1088, title: "Inside the chamber" },
];

function Gallery() {
  const [active, setActive] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const startX = useRef<number | null>(null);
  const current = active === null ? undefined : artwork[active];
  const isOpen = Boolean(current);

  useEffect(() => {
    if (!isOpen || !dialog.current) return;
    dialog.current.showModal();
    closeButton.current?.focus({ preventScroll: true });
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  function change(delta: number) {
    setActive((index) =>
      index === null ? index : (index + delta + artwork.length) % artwork.length,
    );
  }

  function close() {
    setActive(null);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <ReviewShell>
      <PageIntro
        label="YDS gallery"
        title={
          <>
            Inside <em>Parliament.</em>
          </>
        }
        description="Look through the original Parliament entrance artwork at full size."
      />
      <section className="summit-width summit-content">
        <h2>Entrance artwork</h2>
        <div className="summit-contact-sheet">
          {artwork.map((item, index) => (
            <button
              key={item.src}
              type="button"
              onClick={(e) => {
                trigger.current = e.currentTarget;
                setActive(index);
              }}
              aria-label={`Open ${item.title}`}
            >
              <img src={item.src} alt="" width={item.width} height={item.height} loading="lazy" />
              <span>{item.title}</span>
            </button>
          ))}
        </div>
        <p className="summit-empty gallery-note">
          Summit event photographs have yet to be published.
        </p>
      </section>
      <dialog
        ref={dialog}
        onClose={close}
        aria-labelledby="gallery-caption"
        className="summit-lightbox"
        onClick={(e) => {
          if (e.currentTarget === e.target) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            change(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        {current && active !== null && (
          <div className="summit-lightbox-inner">
            <div className="summit-lightbox-bar">
              <p id="gallery-caption" aria-live="polite">
                {current.title} · {active + 1} of {artwork.length}
              </p>
              <button
                type="button"
                ref={closeButton}
                aria-label="Close gallery"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <img
              src={current.src}
              alt={current.title}
              draggable={false}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                startX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (startX.current !== null) {
                  const difference = e.clientX - startX.current;
                  if (Math.abs(difference) > 45) change(difference > 0 ? -1 : 1);
                }
                startX.current = null;
              }}
              onPointerCancel={() => {
                startX.current = null;
              }}
            />
            <div className="summit-lightbox-bar">
              <button type="button" onClick={() => change(-1)} aria-label="Previous image">
                <ChevronLeft />
              </button>
              <button type="button" onClick={() => change(1)} aria-label="Next image">
                <ChevronRight />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ReviewShell>
  );
}
