import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { groupSponsors, sponsorWebsite, type Sponsor } from "@/config/sponsors";
import { usePublicRecords } from "./event-data";
import "./sponsors.css";

function SponsorMark({ sponsor }: { sponsor: Sponsor }) {
  const [portrait, setPortrait] = useState(false);
  const [failed, setFailed] = useState(false);
  const href = sponsorWebsite(sponsor.websiteUrl);
  const hasLogo = sponsor.logoId && !failed;
  const contents = (
    <>
      <span className="sponsor-plate" data-portrait={portrait}>
        {hasLogo ? (
          <img
            loading="lazy"
            decoding="async"
            src={"/api/images/" + sponsor.logoId}
            alt=""
            onLoad={({ currentTarget }) =>
              setPortrait(currentTarget.naturalWidth < currentTarget.naturalHeight * 0.92)
            }
            onError={() => setFailed(true)}
          />
        ) : (
          <strong>{sponsor.name}</strong>
        )}
      </span>
      <span className="sponsor-caption">
        {hasLogo && <strong>{sponsor.name}</strong>}
        <small>
          {sponsor.category}
          {href && <ArrowUpRight size={15} aria-hidden="true" />}
        </small>
      </span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer sponsored">
      {contents}
    </a>
  ) : (
    <div>{contents}</div>
  );
}

export function SponsorShowcase() {
  const { data, isError, isPending, refetch } = usePublicRecords();
  const groups = groupSponsors(data?.sponsors ?? []);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = root.current;
    if (
      !host ||
      !("IntersectionObserver" in window) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("sponsor-arrived");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.06 },
    );
    host
      .querySelectorAll(".sponsor-tier li:not(.sponsor-arrived)")
      .forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [data?.sponsors]);
  return (
    <div className="sponsor-honours" ref={root}>
      {!groups.length && (
        <div className="sponsor-notice" role="status">
          {isPending ? (
            "Loading sponsors…"
          ) : isError ? (
            <>
              Sponsors are temporarily unavailable.{" "}
              <button onClick={() => void refetch()}>Try again</button>
            </>
          ) : (
            "Our sponsors will be announced here."
          )}
        </div>
      )}
      {groups.map(({ tier, members }) => (
        <section
          className="sponsor-tier"
          data-tier={tier}
          key={tier}
          aria-label={tier + " sponsors"}
        >
          <ul data-count={members.length}>
            {members.map((s, i) => (
              <li key={s.id} style={{ "--delay": (i % 3) * 65 + "ms" } as CSSProperties}>
                <SponsorMark key={s.logoId} sponsor={s} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
