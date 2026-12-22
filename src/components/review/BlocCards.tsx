import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { BLOC_BRIEFINGS, type BlocBriefing } from "@/config/bloc-briefings";
import { partyImage, type Party } from "./party-data";
import "./parties.css";

export function normalizeBlocKey(
  classification?: string | null,
): "NDA" | "INDIA" | "FEDERAL" | "INDEPENDENT" {
  const c = (classification || "").trim().toUpperCase();
  if (c.includes("NDA")) return "NDA";
  if (c.includes("INDIA") || c.includes("I.N.D.I.A") || c === "INC") return "INDIA";
  if (c.includes("FEDERAL")) return "FEDERAL";
  return "INDEPENDENT";
}

export function BlocLogoStrip({
  parties,
  interactive = true,
}: {
  parties: Party[];
  interactive?: boolean;
}) {
  if (!parties.length) return null;
  return (
    <div className="flex flex-wrap gap-2 items-center justify-center">
      {parties.map((party) => {
        const src = partyImage(party);
        const inner = (
          <>
            {src ? (
              <img
                src={src}
                alt={party.name}
                className="w-full h-full object-contain"
                loading="lazy"
              />
            ) : (
              <span className="text-[9px] font-bold text-[#0e1c28]">
                {party.abbreviation || party.name.slice(0, 3)}
              </span>
            )}
            <span
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#08121a] text-[#f0ece2] border border-[#af8950]/40 text-[10px] font-medium shadow-md z-30"
            >
              {party.name}
            </span>
          </>
        );

        const cls =
          "group relative w-10 h-10 rounded-full bg-white border border-[#af8950]/40 p-1 flex items-center justify-center shadow-sm hover:scale-110 transition-transform";

        return interactive ? (
          <Link
            key={party.id}
            to="/parties/$partyId"
            params={{ partyId: party.id }}
            title={party.name}
            aria-label={`${party.name} (${party.abbreviation})`}
            className={cls}
            onClick={(e) => e.stopPropagation()}
          >
            {inner}
          </Link>
        ) : (
          <span key={party.id} title={party.name} className={cls}>
            {inner}
          </span>
        );
      })}
    </div>
  );
}

function BlocPlacard({ bloc, blocParties }: { bloc: BlocBriefing; blocParties: Party[] }) {
  const [flipped, setFlipped] = useState(false);
  const detailsId = "bloc-roll-" + bloc.key;

  return (
    <article
      className="party-placard"
      data-flipped={flipped}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setFlipped(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement))
          setFlipped(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFlipped(false);
      }}
    >
      <Link
        className="mobile-party-link"
        to="/parties/bloc/$blocKey"
        params={{ blocKey: bloc.key.toLowerCase() }}
      >
        <span>
          <small>
            {bloc.abbreviation} · {blocParties.length} parties
          </small>
          <strong>{bloc.fullName}</strong>
        </span>
        <ArrowUpRight size={16} />
      </Link>
      <button
        className="placard-flip"
        type="button"
        aria-label={`Flip ${bloc.fullName} card`}
        aria-expanded={flipped}
        aria-controls={detailsId}
        onClick={() => setFlipped((prev) => !prev)}
      />
      <div className="placard-inner">
        {/* FRONT: Exact Desk Placard Style */}
        <div className="placard-front" aria-hidden={flipped}>
          <div className="placard-brass-header">
            <span className="placard-screws screw-left" />
            <span className="placard-bloc-badge">
              {bloc.abbreviation} · {blocParties.length}{" "}
              {blocParties.length === 1 ? "PARTY" : "PARTIES"}
            </span>
            <span className="placard-screws screw-right" />
          </div>

          <div className="py-3 flex items-center justify-center flex-1">
            <BlocLogoStrip parties={blocParties} interactive={false} />
          </div>

          <div className="placard-nameplate">
            <span className="placard-abbr">{bloc.parliamentaryRole}</span>
            <h3 className="placard-party-name">{bloc.fullName}</h3>
          </div>
        </div>

        {/* BACK: Only Party Logos (clickable to Dossier) */}
        <div className="placard-back" id={detailsId} aria-hidden={!flipped} inert={!flipped}>
          <div
            className="placard-back-content"
            style={{ display: "flex", flexDirection: "column", height: "100%" }}
          >
            <div className="placard-back-header">
              <span className="placard-back-bloc">{bloc.abbreviation}</span>
              <span className="placard-back-region">{blocParties.length} PARTIES</span>
            </div>

            <div className="flex-1 flex items-center justify-center py-2">
              <div className="flex flex-wrap gap-2.5 items-center justify-center">
                {blocParties.map((party) => {
                  const src = partyImage(party);
                  return (
                    <Link
                      key={party.id}
                      to="/parties/$partyId"
                      params={{ partyId: party.id }}
                      viewTransition
                      title={party.name}
                      aria-label={`Read dossier for ${party.name}`}
                      style={{ position: "relative", zIndex: 3 }}
                      className="group w-12 h-12 rounded-full bg-white border border-[#af8950]/50 p-1.5 flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
                    >
                      {src ? (
                        <img
                          src={src}
                          alt={party.name}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-[#0e1c28]">
                          {party.abbreviation}
                        </span>
                      )}
                      <span
                        role="tooltip"
                        className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#08121a] text-[#f0ece2] border border-[#af8950]/40 text-[10px] font-medium shadow-md z-30"
                      >
                        {party.name}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="placard-back-footer" style={{ position: "relative", zIndex: 10 }}>
            <Link
              to="/parties/bloc/$blocKey"
              params={{ blocKey: bloc.key.toLowerCase() }}
              viewTransition
              className="placard-brief-cta"
              aria-label={`Explore ${bloc.fullName} dossier`}
            >
              Explore {bloc.abbreviation} bloc{" "}
              <ArrowUpRight size={14} className="placard-cta-icon" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ParliamentaryBlocCards({ parties }: { parties: Party[] }) {
  const grouped = new Map<"NDA" | "INDIA" | "FEDERAL" | "INDEPENDENT", Party[]>([
    ["NDA", []],
    ["INDIA", []],
    ["FEDERAL", []],
    ["INDEPENDENT", []],
  ]);

  for (const p of parties) {
    const k = normalizeBlocKey(p.classification);
    grouped.get(k)!.push(p);
  }

  return (
    <div className="party-placard-grid mt-10">
      {BLOC_BRIEFINGS.map((bloc) => (
        <BlocPlacard key={bloc.key} bloc={bloc} blocParties={grouped.get(bloc.key) || []} />
      ))}
    </div>
  );
}
