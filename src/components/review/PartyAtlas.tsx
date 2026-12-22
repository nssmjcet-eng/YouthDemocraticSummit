import { useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { normalizeBlocKey } from "./BlocCards";
import { partySnapshot } from "@/config/party-snapshot";
import { partyImage, type Party } from "./party-data";
import "./party-atlas.css";
import outlines from "@/config/india-paths.json";

// Geographic labels resolve against the simulation’s regional assignments.
const geography = [
  ["JK", "Jammu & Kashmir and Ladakh"],
  ["HP", "Himachal Pradesh"],
  ["PB", "Punjab"],
  ["CH", "Chandigarh"],
  ["UK", "Uttarakhand"],
  ["RJ", "Rajasthan"],
  ["HR", "Haryana"],
  ["DL", "Delhi"],
  ["UP", "Uttar Pradesh"],
  ["BR", "Bihar"],
  ["SK", "Sikkim"],
  ["GJ", "Gujarat"],
  ["MP", "Madhya Pradesh"],
  ["CG", "Chhattisgarh"],
  ["JH", "Jharkhand"],
  ["WB", "West Bengal"],
  ["AR", "Arunachal Pradesh"],
  ["AS", "Assam"],
  ["NL", "Nagaland"],
  ["ML", "Meghalaya"],
  ["MN", "Manipur"],
  ["TR", "Tripura"],
  ["MZ", "Mizoram"],
  ["DH", "Dadra and Nagar Haveli and Daman and Diu"],
  ["MH", "Maharashtra"],
  ["TS", "Telangana"],
  ["OD", "Odisha"],
  ["GA", "Goa"],
  ["KA", "Karnataka"],
  ["AP", "Andhra Pradesh"],
  ["KL", "Kerala"],
  ["TN", "Tamil Nadu"],
  ["PY", "Puducherry"],
  ["LD", "Lakshadweep"],
  ["AN", "Andaman and Nicobar Islands"],
] as const;
const blocs = { NDA: "NDA", INDIA: "INDIA", FEDERAL: "Federal", INDEPENDENT: "Independent" };
const colours = { NDA: "#934627", INDIA: "#215e54", FEDERAL: "#644b77", INDEPENDENT: "#3d526b" };
const normal = (value: string) => value.toLowerCase().replaceAll("&", "and");
function partyRegion(p: Party) {
  return p.region?.trim() || partySnapshot.find((entry) => entry.id === p.id)?.region || "";
}
function matches(p: Party, code: string, name: string) {
  const region = normal(partyRegion(p));
  return (
    (code === "JK" && (region.includes("jammu") || region.includes("ladakh"))) ||
    region.includes(normal(name)) ||
    (code === "DH" && region.includes("daman and diu"))
  );
}
// Interior label points in the source map’s 612 × 696 coordinate system.
const labelPoints: Record<(typeof geography)[number][0], [number, number]> = {
  JK: [157, 71],
  HP: [183, 128],
  PB: [150, 159],
  CH: [181, 161],
  UK: [233, 172],
  RJ: [122, 262],
  HR: [168, 196],
  DL: [188, 211],
  UP: [251, 248],
  BR: [357, 282],
  SK: [424, 237],
  GJ: [81, 343],
  MP: [209, 335],
  CG: [279, 385],
  JH: [359, 329],
  WB: [406, 345],
  AR: [553, 217],
  AS: [515, 267],
  NL: [553, 271],
  ML: [465, 283],
  MN: [535, 304],
  TR: [489, 326],
  MZ: [516, 326],
  DH: [94, 399],
  MH: [142, 427],
  TS: [224, 462],
  OD: [345, 388],
  GA: [124, 511],
  KA: [162, 536],
  AP: [214, 525],
  KL: [172, 610],
  TN: [209, 610],
  PY: [242, 586],
  LD: [89, 604],
  AN: [507, 612],
};
function MapEmblem({
  party,
  x,
  y,
  active,
  choose,
}: {
  party: Party;
  x: number;
  y: number;
  active: boolean;
  choose: (id: string) => void;
}) {
  const src = partyImage(party);
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={active}
      aria-controls="atlas-profile"
      className="atlas-emblem"
      onClick={() => choose(party.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          choose(party.id);
        }
      }}
      aria-label={"Show " + party.name}
    >
      <title>{party.name + " \u00b7 " + partyRegion(party)}</title>
      <g transform={`translate(${x} ${y})`}>
        <circle
          r="17"
          fill="white"
          stroke={colours[normalizeBlocKey(party.classification)]}
          strokeWidth="2"
        />
        {src ? (
          <image
            href={src}
            x="-14"
            y="-14"
            width="28"
            height="28"
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <text textAnchor="middle" y="4">
            {party.abbreviation}
          </text>
        )}
      </g>
    </g>
  );
}
export function PartyAtlas({ parties }: { parties: Party[] }) {
  const [bloc, setBloc] = useState(""),
    [place, select] = useState("");
  const [partyId, setPartyId] = useState("");
  const visible = parties.filter((p) => !bloc || normalizeBlocKey(p.classification) === bloc);
  const state = geography.find(([code]) => place === code);
  const rows = visible.filter((p) =>
    state
      ? matches(p, state[0], state[1])
      : place === "national"
        ? normal(partyRegion(p)).includes("pan-india")
        : true,
  );
  const featured = rows.find((p) => p.id === partyId) || rows[0];
  function chooseParty(id: string) {
    select("");
    setPartyId(id);
  }
  const national = visible.filter((p) => normal(partyRegion(p)).includes("pan-india"));
  const regional = visible
    .filter((p) => !national.includes(p))
    .map((p) => {
      const region = normal(partyRegion(p));
      const places = geography.filter(([code, name]) => matches(p, code, name));
      // Prefer the selected state for multi-state delegations, otherwise the first named region.
      const anchor =
        places.find(([code]) => code === place) ||
        places.find(([, name]) => region.startsWith(normal(name))) ||
        places[0];
      return { party: p, anchor: anchor?.[0] };
    });
  return (
    <section className="party-atlas" aria-labelledby="atlas-title">
      <header>
        <div>
          <h2 id="atlas-title">India’s party map</h2>
          <p>Explore YDS delegations by state, union territory and parliamentary bloc.</p>
        </div>
        <label>
          Parliamentary bloc
          <select
            value={bloc}
            onChange={(e) => {
              setBloc(e.target.value);
              setPartyId("");
              select("");
            }}
          >
            <option value="">All blocs</option>
            {Object.entries(blocs).map(([key, text]) => (
              <option key={key} value={key}>
                {text}
              </option>
            ))}
          </select>
        </label>
      </header>
      <div className="party-atlas-layout">
        <figure>
          <svg viewBox="0 0 612 696" role="group" aria-label="Interactive regional map of India">
            {geography.map(([code, name]) => {
              const represented = visible.filter((p) => matches(p, code, name));
              const bands = [
                ...new Set(represented.map((p) => normalizeBlocKey(p.classification))),
              ];
              function choose() {
                setPartyId("");
                select(place === code ? "" : code);
              }
              const gradientId = "bloc-region-" + code;
              return (
                <g
                  key={code}
                  role="button"
                  aria-label={name + ", " + represented.length + " delegations"}
                  aria-pressed={place === code}
                  tabIndex={0}
                  onClick={choose}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      choose();
                    }
                  }}
                >
                  <title>{name + " \u00b7 " + (represented.map((p) => p.abbreviation).join(", ") || "No delegation")}</title>
                  {bands.length > 1 && (
                    <defs>
                      <linearGradient id={gradientId}>
                        {bands.flatMap((key, i) => [
                          <stop
                            key={key + "a"}
                            offset={i / bands.length}
                            stopColor={colours[key]}
                          />,
                          <stop
                            key={key + "b"}
                            offset={(i + 1) / bands.length}
                            stopColor={colours[key]}
                          />,
                        ])}
                      </linearGradient>
                    </defs>
                  )}
                  <path
                    d={outlines[code]}
                    fill={
                      bands.length > 1
                        ? "url(#" + gradientId + ")"
                        : bands[0]
                          ? colours[bands[0]]
                          : "#dcd8c9"
                    }
                  />
                </g>
              );
            })}
            {regional.map(({ party, anchor }, index) => {
              if (!anchor) return null;
              const group = regional.filter((entry) => entry.anchor === anchor);
              const offset =
                group.length > 1
                  ? (group.indexOf(regional[index]!) - (group.length - 1) / 2) * 34
                  : 0;
              const [x, y] = labelPoints[anchor];
              return (
                <MapEmblem
                  active={featured?.id === party.id}
                  choose={chooseParty}
                  key={party.id}
                  party={party}
                  x={x + offset}
                  y={y}
                />
              );
            })}
            {national.length > 0 && (
              <g className="atlas-national">
                <text x="362" y="476">
                  Pan-India
                </text>
                {national.map((party, i) => (
                  <MapEmblem
                    active={featured?.id === party.id}
                    choose={chooseParty}
                    key={party.id}
                    party={party}
                    x={380 + (i % 4) * 41}
                    y={505 + Math.floor(i / 4) * 42}
                  />
                ))}
              </g>
            )}
          </svg>
          <figcaption><details><summary>Map credits</summary>YDS simulation regions. Jammu &amp; Kashmir and Ladakh share an outline. Adapted from{" "}
            <a href="https://mapsvg.com/maps/india">MapSVG</a> via{" "}
            <a href="https://github.com/VictorCazanave/svg-maps/tree/master/packages/india">
              SVG Maps
            </a>{" "}
            · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
          </details></figcaption>
          <div className="atlas-key">
            {Object.entries(colours).map(([key, c]) => (
              <span key={key} style={{ "--swatch": c } as CSSProperties}>
                {blocs[key as keyof typeof blocs]}
              </span>
            ))}
          </div>
        </figure>
        <aside id="atlas-profile" className="atlas-profile">
          {featured ? (
            <>
              <div className="atlas-profile-body" key={featured.id}>
                <div className="atlas-profile-crest">
                  {partyImage(featured) && <img src={partyImage(featured)!} alt="" />}
                  <span>
                    {blocs[normalizeBlocKey(featured.classification)]} · {featured.abbreviation}
                  </span>
                </div>
                <h3 aria-live="polite">{featured.name}</h3>
                <p className="atlas-profile-region">{partyRegion(featured)}</p>
                {featured.ideology && (
                  <div className="atlas-platform">
                    <h4>Policy interests</h4>
                    <p>{featured.ideology}</p>
                  </div>
                )}
                <Link to="/parties/$partyId" params={{ partyId: featured.id }}>
                  Read party brief ↗
                </Link>
              </div>
              {rows.length > 1 && (
                <nav aria-label="Browse mapped parties">
                  <button
                    type="button"
                    aria-label="Previous party"
                    onClick={() =>
                      setPartyId(rows[(rows.indexOf(featured) + rows.length - 1) % rows.length]!.id)
                    }
                  >
                    ←
                  </button>
                  <span>
                    {rows.indexOf(featured) + 1} of {rows.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next party"
                    onClick={() => setPartyId(rows[(rows.indexOf(featured) + 1) % rows.length]!.id)}
                  >
                    →
                  </button>
                </nav>
              )}
            </>
          ) : (
            <p>No delegation matches this selection{state ? " in " + state[1] : ""}.</p>
          )}
        </aside>
      </div>
    </section>
  );
}
