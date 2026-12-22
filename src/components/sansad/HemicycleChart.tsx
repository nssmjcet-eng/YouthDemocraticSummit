import { partyImage } from "@/components/review/party-data";
import { useMemo, useState } from "react";

export interface HemicycleSeat {
  participantId: string;
  fullName: string;
  photoId?: string | null;
  house: "LOK_SABHA" | "RAJYA_SABHA";
  seatNumber: number;
  partyName: string;
  partyAbbreviation?: string | null;
  partyLogoId?: string | null;
  bloc: "NDA" | "INDIA" | "FEDERAL" | "INDEPENDENT";
  portfolio?: string;
  constituency?: string;
  state?: string;
}

const BLOC_COLORS: Record<string, string> = {
  NDA: "#ab663b",
  INDIA: "#1f5c3e",
  FEDERAL: "#6d4c8c",
  INDEPENDENT: "#6b7280",
};

const BLOC_LABELS: Record<string, string> = {
  NDA: "NDA",
  INDIA: "I.N.D.I.A",
  FEDERAL: "Federal Bloc",
  INDEPENDENT: "Independent Bloc",
};

export function HemicycleChart({
  seats,
  activeSpeakerId,
  houseLabel,
  layoutHouse,
}: {
  seats: HemicycleSeat[];
  activeSpeakerId?: string | null;
  houseLabel?: string;
  layoutHouse?: string;
}) {
  const [selected, setSelected] = useState<HemicycleSeat | null>(null);

  const positioned = useMemo(() => {
    const slots: Array<{ member: HemicycleSeat | undefined; house: string; number: number }> = [];
    if (layoutHouse) {
      const chambers =
        layoutHouse === "JOINT_SITTING" ? ["LOK_SABHA", "RAJYA_SABHA"] : [layoutHouse];
      for (const house of chambers) {
        const byNumber = new Map(
          seats.filter((s) => s.house === house).map((s) => [s.seatNumber, s]),
        );
        for (let number = 1; number <= (house === "LOK_SABHA" ? 75 : 50); number++)
          slots.push({ house, number, member: byNumber.get(number) });
      }
    } else
      for (const member of seats)
        slots.push({ house: member.house, number: member.seatNumber, member });
    const total = slots.length;
    const rows = total > 80 ? 5 : total > 55 ? 4 : 3;
    const cx = 320;
    const cy = 285;
    const minR = 115;
    const rowGap = total > 80 ? 32 : 40;

    const result: Array<(typeof slots)[number] & { x: number; y: number }> = [];
    let idx = 0;
    for (let r = 0; r < rows && idx < total; r++) {
      const radius = minR + r * rowGap;
      const remainingRows = rows - r;
      const remainingSeats = total - idx;
      const countInRow = Math.ceil(remainingSeats / remainingRows);

      for (let i = 0; i < countInRow && idx < total; i++) {
        const t = countInRow === 1 ? 0.5 : i / (countInRow - 1);
        const angle = Math.PI - t * Math.PI;
        const x = cx + radius * Math.cos(angle);
        const y = cy - radius * Math.sin(angle);
        result.push({ ...slots[idx]!, x, y });
        idx++;
      }
    }
    return result;
  }, [seats, layoutHouse]);

  const highlighted =
    seats.find((seat) => seat.participantId === selected?.participantId) ||
    seats.find((s) => s.participantId === activeSpeakerId) ||
    null;

  return (
    <div className="sansad-glass-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#73552d] font-bold">
            Interactive Chamber Floor
          </p>
          <h3 className="text-lg font-semibold text-[#1c2e22]">
            {houseLabel || "Parliamentary Hemicycle"} ({positioned.length} Seats)
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#425644]">
          {Object.entries(BLOC_LABELS).map(([k, label]) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: BLOC_COLORS[k] }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>

      {!layoutHouse && seats.length <= 8 ? (
        <div className="small-roster" aria-label="House seats">
          {seats.map((seat) => (
            <button
              key={seat.participantId}
              type="button"
              aria-pressed={highlighted?.participantId === seat.participantId}
              onClick={() => setSelected(seat)}
            >
              <span>{seat.participantId}</span>
              <strong>{seat.fullName}</strong>
              {seat.participantId === activeSpeakerId && <em>Speaking</em>}
            </button>
          ))}
          {seats.length === 0 && <p>No seats assigned.</p>}
        </div>
      ) : (
        <div className="relative w-full overflow-hidden">
          <svg
            viewBox="0 0 640 315"
            className="w-full h-auto max-h-[340px]"
            role="group"
            aria-label="Parliamentary Seating Chart"
          >
            <path
              d="M 245 285 A 75 75 0 0 1 395 285"
              fill="rgba(171, 102, 59, 0.08)"
              stroke="rgba(171, 102, 59, 0.45)"
              strokeWidth="1.5"
            />
            <text
              x="320"
              y="274"
              textAnchor="middle"
              fill="#73552d"
              fontSize="10"
              fontWeight="700"
              letterSpacing="2"
            >
              CHAIR
            </text>

            {positioned.map(({ member: seat, house, number, x, y }) => {
              if (!seat)
                return (
                  <circle key={house + number} cx={x} cy={y} r={5} fill="#e0dbcc" stroke="#a89f89">
                    <title>
                      {house.replace("_", " ")} · Seat {number} · Unassigned
                    </title>
                  </circle>
                );
              const isActive = seat.participantId === activeSpeakerId;
              const isSelected = selected?.participantId === seat.participantId;
              const color = BLOC_COLORS[seat.bloc] || BLOC_COLORS["INDEPENDENT"];
              return (
                <g
                  key={seat.participantId}
                  transform={`translate(${x}, ${y})`}
                  onClick={() => setSelected(seat)}
                  onKeyDown={(e) => {
                    if (["Enter", " "].includes(e.key)) {
                      e.preventDefault();
                      setSelected(seat);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${seat.fullName}, ${seat.participantId}, ${seat.partyName}, Seat ${seat.seatNumber}`}
                  className="sansad-seat-node focus:outline-none"
                >
                  {isActive && (
                    <circle r="11" fill="none" stroke="#ab663b" strokeWidth="2" opacity="0.9">
                      <animate
                        attributeName="r"
                        values="8;14;8"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.9;0.2;0.9"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                  <circle
                    r={isActive || isSelected ? 7 : 5.2}
                    fill={isActive ? "#d97706" : color}
                    stroke={isSelected ? "#1c2e22" : "rgba(255,255,255,0.85)"}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {seats.length > 0 && (layoutHouse || seats.length > 8) && (
        <label className="mt-4 grid gap-1 text-sm text-[#243a2d] sm:hidden">
          Find a member by seat
          <select
            className="w-full min-h-11 min-w-0 rounded border bg-white px-2 text-base"
            value={
              seats.some((seat) => seat.participantId === selected?.participantId)
                ? selected?.participantId
                : ""
            }
            onChange={(event) =>
              setSelected(seats.find((seat) => seat.participantId === event.target.value) ?? null)
            }
          >
            <option value="">Select a member</option>
            {positioned.map(
              ({ member }) =>
                member && (
                  <option key={member.participantId} value={member.participantId}>
                    {member.house.replace("_", " ")} · {member.seatNumber} · {member.fullName}
                  </option>
                ),
            )}
          </select>
        </label>
      )}
      {highlighted && (
        <div className="mt-3 p-3.5 rounded-lg bg-[#f3efe4] border border-[#243a2d]/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {highlighted.photoId && (
              <img
                key={highlighted.photoId}
                src={"/api/images/" + highlighted.photoId}
                alt={highlighted.fullName}
                className="w-14 h-16 object-cover"
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            )}
            {highlighted.partyLogoId && (
              <img
                key={highlighted.partyLogoId}
                src={partyImage({ logoId: highlighted.partyLogoId }) ?? undefined}
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
                alt={highlighted.partyName}
                className="w-9 h-9 rounded object-contain bg-white p-1 border border-[#243a2d]/15"
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#1c2e22] text-sm">{highlighted.fullName}</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#ab663b]/15 text-[#73552d] border border-[#ab663b]/30">
                  {highlighted.participantId}
                </span>
                {highlighted.participantId === activeSpeakerId && (
                  <span className="text-[11px] px-2 py-0.5 rounded bg-[#1f5c3e]/15 text-[#1f5c3e] font-semibold">
                    NOW SPEAKING
                  </span>
                )}
              </div>
              <p className="text-xs text-[#425644] mt-0.5">
                {highlighted.partyName} · {BLOC_LABELS[highlighted.bloc] || highlighted.bloc} · Seat
                #{highlighted.seatNumber}
                {" · "}
                {highlighted.house.replace("_", " ")}
                {highlighted.constituency && " · " + highlighted.constituency}
                {highlighted.state && " · " + highlighted.state}
                {highlighted.portfolio ? ` · ${highlighted.portfolio}` : ""}
              </p>
            </div>
          </div>
          {selected && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs text-[#526052] hover:text-[#1c2e22] px-2 py-1"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
