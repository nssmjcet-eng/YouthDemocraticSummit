import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { firebaseAuth } from "@/integrations/firebase/client";
import { getDeclaredRoll, getParliamentArchive } from "@/functions/sansad";
import { usePublicRecords } from "@/components/review/event-data";
import { partySnapshot } from "@/config/party-snapshot";
import { PartyChamber } from "@/components/review/PartyChamber";
import { HemicycleChart, type HemicycleSeat } from "./HemicycleChart";
import { DivisionResultChart } from "./DivisionResultChart";
import { SpeakerTimer } from "./SpeakerTimer";
import { FeedState, PageHeading, useBroadcast } from "./DigitalParliament";
import { billTitle, legislativeStages } from "@/config/digital-legislation";

const houses = [
  ["LOK_SABHA", "Lok Sabha"],
  ["RAJYA_SABHA", "Rajya Sabha"],
  ["JOINT_SITTING", "Joint sitting"],
];
const label = (code: string) => houses.find((x) => x[0] === code)?.[1] || code;
function useRecords(
  kind: string,
  house = "",
  search = "",
  day = "",
  page = 0,
  enabled = true,
  latestStages = false,
  session = "",
) {
  const uid = firebaseAuth?.currentUser?.uid;
  const publicRoll = kind === "Division";
  const input = { kind, house, search, day, page, latestStages, session };
  return useQuery({
    queryKey: ["parliament-records", publicRoll ? "public" : uid, input],
    queryFn: async () =>
      publicRoll
        ? getDeclaredRoll({ data: { house, day, search, page } })
        : getParliamentArchive({
            data: { ...input, idToken: await firebaseAuth!.currentUser!.getIdToken() },
          }),
    enabled: enabled && (publicRoll || Boolean(uid)),
    refetchInterval: publicRoll ? 60_000 : 12_000,
    refetchIntervalInBackground: false,
  });
}
function Records({ kind = "", house = "", search = "", day = "", session = "" }) {
  const [page, setPage] = useState(0);
  const [id, select] = useState("");
  const q = useRecords(kind, house, search, day, page, true, false, session);
  const rows = q.data?.rows || [];
  const motion = rows.find((r) => r.id === id) || rows[0];
  return (
    <div className="dp-records">
      {q.isError ? (
        <button onClick={() => void q.refetch()}>Unable to load records · Retry</button>
      ) : q.isPending ? (
        <p>Reading the parliamentary record…</p>
      ) : !rows.length ? (
        <p>
          {kind === "Division"
            ? "No declared divisions match this selection."
            : "No published records match this selection."}
        </p>
      ) : kind === "Division" && motion ? (
        <>
          <label>
            Declared motion
            <select value={motion.id} onChange={(e) => select(e.target.value)}>
              {rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.motionCode} · {r.title}
                </option>
              ))}
            </select>
          </label>
          <p className="dp-note">{motion.majorityType.replaceAll("_", " ")}</p>
          <DivisionResultChart
            title={motion.title}
            motionCode={motion.motionCode}
            house={motion.house}
            tally={motion.tally}
            declaredAt={motion.date}
          />
        </>
      ) : (
        rows.map((r) => (
          <article key={r.id}>
            <small>
              {[
                r.kind,
                label(r.house),
                new Date(r.date).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
            <h3>{r.title}</h3>
            <p>{r.detail}</p>
            {r.kind === "Division" && <Link to="/sansad-live/results">Division results ↗</Link>}
          </article>
        ))
      )}
      {(page > 0 || q.data?.more) && (
        <div className="dp-tools">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>Page {page + 1}</span>
          <button disabled={!q.data?.more} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
export function Chamber() {
  const q = useBroadcast(),
    roster = usePublicRecords();
  const [mode, setMode] = useState("Political parties"),
    [seat, setSeat] = useState(""),
    [choice, choose] = useState("");
  const data = q.data?.published ? q.data : undefined,
    house = choice || data?.activeHouse || "LOK_SABHA";
  const available = houses.filter((x) => x[0] !== "JOINT_SITTING" || data?.jointSittingAuthorized);
  const selectedHouse = available.some((x) => x[0] === house) ? house : "LOK_SABHA";
  const members = ((data?.allSeats || []) as unknown as HemicycleSeat[]).filter(
    (x) => selectedHouse === "JOINT_SITTING" || x.house === selectedHouse,
  );
  const speaker = data?.session?.currentSpeaker;
  return (
    <>
      <PageHeading
        title="Parliamentary Chamber"
        subtitle="Explore the party benches, locate a member or inspect a declared vote."
      />
      <div className="dp-tools" aria-label="Chamber view">
        {["Political parties", "Members", "Division results"].map((x) => (
          <button key={x} aria-pressed={x === mode} onClick={() => setMode(x)}>
            {x}
          </button>
        ))}
        {mode !== "Political parties" && (
          <label>
            House{" "}
            <select value={selectedHouse} onChange={(e) => choose(e.target.value)}>
              {available.map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {mode === "Political parties" ? (
        <PartyChamber
          parties={roster.data?.parties || partySnapshot}
          selectedId={seat}
          onSelect={setSeat}
        />
      ) : (
        <FeedState query={q}>
          {mode === "Members" ? (
            <>
              <p className="dp-note">
                {members.length} assigned ·{" "}
                {Math.max(
                  0,
                  (selectedHouse === "LOK_SABHA"
                    ? 75
                    : selectedHouse === "RAJYA_SABHA"
                      ? 50
                      : 125) - members.length,
                )}{" "}
                unassigned
              </p>
              <HemicycleChart
                key={selectedHouse}
                seats={members}
                activeSpeakerId={speaker?.status !== "ENDED" ? speaker?.participantId : undefined}
                layoutHouse={selectedHouse}
                houseLabel={label(selectedHouse)}
              />
              {speaker &&
                speaker.status !== "ENDED" &&
                members.some((m) => m.participantId === speaker.participantId) && (
                  <div className="dp-tools">
                    {speaker.fullName}
                    <SpeakerTimer speaker={speaker} serverTime={data?.serverTime} />
                  </div>
                )}
            </>
          ) : (
            <Records key={selectedHouse} kind="Division" house={selectedHouse} />
          )}
        </FeedState>
      )}
    </>
  );
}
export function Archives() {
  const q = useBroadcast(),
    [kind, setKind] = useState(""),
    [house, setHouse] = useState(""),
    [search, setSearch] = useState(""),
    [day, setDay] = useState(""),
    [session, setSession] = useState("");
  return (
    <>
      <PageHeading
        title="Parliamentary Archives"
        subtitle="Search the published record by subject, House, record type or sitting date."
      />
      <FeedState query={q}>
        <div className="dp-tools">
          <label>
            Subject
            <input value={search} onChange={(e) => setSearch(e.target.value)} type="search" />
          </label>
          <label>
            House
            <select value={house} onChange={(e) => setHouse(e.target.value)}>
              <option value="">All Houses</option>
              {houses.map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Record type
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">All records</option>
              {[
                "Session",
                "Proceeding",
                "Division",
                "Legislation",
                "Amendment",
                "Announcement",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Session title
            <input value={session} onChange={(e) => setSession(e.target.value)} />
          </label>
          <label>
            Sitting date (IST)
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
        </div>
        <Records
          key={[kind, house, search, day, session].join("|")}
          {...{ kind, house, search, day, session }}
        />
      </FeedState>
    </>
  );
}
export function Results() {
  const q = useBroadcast();
  return (
    <>
      <PageHeading
        title="Official division results"
        subtitle="Declared votes from the summit Houses. Each tally shows the result for the motion as a whole."
      />
      <FeedState query={q}>
        <Records kind="Division" />
      </FeedState>
    </>
  );
}
export function Legislation() {
  const q = useBroadcast();
  const record = useRecords("Legislation", "", "", "", 0, Boolean(q.data?.published), true);
  const rows = q.data?.published ? record.data?.rows : [];
  return (
    <>
      <PageHeading title="From proposal to decision" subtitle={billTitle} />
      <Link to="/structure" hash="bill" className="dp-link">
        Read the legislative agenda ↗
      </Link>
      <div className="dp-note" role="status">
        {!q.data?.published
          ? "The public legislative record is closed."
          : record.isError
            ? "Legislative record unavailable."
            : record.isPending
              ? "Checking the record…"
              : rows?.[0]
                ? "Latest recorded stage · " + rows[0].title
                : "No legislative stage has been recorded."}
      </div>
      <div className="dp-timeline">
        {legislativeStages.map((stage, i) => (
          <details key={stage}>
            <summary>
              <small>{String(i + 1).padStart(2, "0")}</small>
              {stage}
            </summary>
            <p>
              {rows?.find((r) => r.title === stage)?.detail || "No published entry for this stage."}
            </p>
          </details>
        ))}
      </div>
      <p className="dp-note">
        This bill is debated in the YDS simulation. Passage in one House is one step in the
        bicameral process.
      </p>
    </>
  );
}
const divisionSteps = [
  [
    "Motion preparation",
    "The House first hears the question. In a voice vote members say Aye or No and the Chair assesses the voices. A division can be requested to obtain a recorded count.",
  ],
  [
    "Chair approval",
    "The presiding officer approves the motion and the question that eligible MPs will see.",
  ],
  [
    "Voting open",
    "Once the Chair opens the division, the authenticated dashboard offers voting to eligible MPs in that sitting.",
  ],
  [
    "Vote submission",
    "Aye supports the motion. No opposes it. Abstain records participation without supporting either side. Each eligible MP can record one choice.",
  ],
  [
    "Voting closed",
    "The Chair closes the window. The server stops accepting new votes for the motion.",
  ],
  [
    "Verification",
    "Authorised officials check the tally, quorum and applicable majority before declaration.",
  ],
  [
    "Official declaration",
    "The authorised declaration publishes the aggregate result. Individual ballots remain private.",
  ],
] as const;
export function Division() {
  const [step, setStep] = useState(0);
  return (
    <>
      <PageHeading title="Electronic division" subtitle="Every vote shapes the House." />
      <div className="dp-division-demo">
        <small>Procedure walkthrough</small>
        <div className="dp-tools">
          {divisionSteps.map(([title], i) => (
            <button key={title} aria-pressed={step === i} onClick={() => setStep(i)}>
              {i + 1}. {title}
            </button>
          ))}
        </div>
        <article key={step} aria-live="polite">
          <h2>{divisionSteps[step]?.[0]}</h2>
          <p>{divisionSteps[step]?.[1]}</p>
        </article>
        <div className="dp-tools">
          <button disabled={step === 0} onClick={() => setStep(step - 1)}>
            Previous stage
          </button>
          <button disabled={step === 6} onClick={() => setStep(step + 1)}>
            Next stage
          </button>
        </div>
      </div>
      <div className="dp-tools">
        <Link to="/participants">Member sign-in ↗</Link>
        <Link to="/sansad-live/results">View declared divisions ↗</Link>
      </div>
    </>
  );
}
export function Guide() {
  return (
    <>
      <PageHeading
        title="Visitor guide"
        subtitle="Follow the public sitting from the chamber to the declared outcome."
      />
      <nav className="dp-timeline" aria-label="Visitor destinations">
        <article>
          <h2>Explore the benches</h2>
          <p>Select a party emblem to open its brief.</p>
          <Link to="/sansad-live/chamber">Chamber ↗</Link>
        </article>
        <article>
          <h2>Follow the sitting</h2>
          <p>See the recognised speaker, the presiding officer and the current topic.</p>
          <Link to="/sansad-live/proceedings">Proceedings ↗</Link>
        </article>
        <article>
          <h2>Read a declaration</h2>
          <p>Inspect the official outcome and aggregate vote count once a division is declared.</p>
          <Link to="/sansad-live/results">Declared results ↗</Link>
        </article>
      </nav>
    </>
  );
}
