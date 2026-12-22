import { useEffect, useRef, useState } from "react";
import { YDS_CONFIG } from "@/config/yds";
import { useEvent } from "./event-data";

export function SummitClock() {
  const event = useEvent();
  const [now, setNow] = useState<number | null>(null);
  const clock = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = clock.current;
    if (!section) return;
    let timer: number | undefined;
    let visible = false;
    function sync() {
      window.clearInterval(timer);
      if (!visible || document.hidden) return;
      const tick = () => setNow(Date.now());
      tick();
      timer = window.setInterval(tick, 1000);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        sync();
      },
      { rootMargin: "150px" },
    );
    observer.observe(section);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [event.info.countdown, event.record.eventStatus]);
  if (event.record.eventStatus === "COMPLETED") return null;
  const opens = Date.parse(event.info.startsAt),
    closes = Date.parse(event.info.endsAt);
  const inSession = now !== null && now >= opens;
  const ended = now !== null && now >= closes;
  const target = inSession ? closes : opens;
  const seconds = now === null ? null : Math.max(0, Math.ceil((target - now) / 1000));
  const values =
    seconds === null
      ? ["––", "––", "––", "––"]
      : [
          Math.floor(seconds / 86400),
          Math.floor(seconds / 3600) % 24,
          Math.floor(seconds / 60) % 60,
          seconds % 60,
        ].map((value) => String(value).padStart(2, "0"));
  const labels = ["Days", "Hours", "Minutes", "Seconds"];
  const title = event.postponed
    ? "Summit postponed"
    : ended
      ? "The summit has concluded"
      : inSession
        ? "The summit is in session"
        : "Countdown to the summit";
  if (!event.info.countdown) return null;
  return (
    <section ref={clock} className="house-clock" id="event-clock" aria-label="Event time">
      <div className="summit-width clock-layout">
        <div>
          <p className="folio-label">Summit clock · IST</p>
          <h2>{title}</h2>
          <p className="clock-date">
            {event.postponed
              ? event.record.revisedDates || event.message
              : inSession
                ? event.record.revisedDates || YDS_CONFIG.datesShort
                : new Intl.DateTimeFormat("en-IN", {
                    timeZone: "Asia/Kolkata",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                  }).format(opens) + " IST"}
          </p>
        </div>
        {!event.postponed && !ended && (
          <div
            className="clock-units"
            role="timer"
            aria-live="off"
            aria-label={values.map((v, i) => v + " " + labels[i]).join(", ")}
          >
            {values.map((value, i) => (
              <div key={labels[i]} aria-hidden="true">
                <strong key={value}>{value}</strong>
                <span>{labels[i]}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
