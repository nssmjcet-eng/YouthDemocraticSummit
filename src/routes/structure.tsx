import { KineticText } from "@/components/review/KineticText";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { PARLIAMENTARY_JOURNEY_CONFIG as journey } from "@/config/parliamentaryJourney";
import {
  AI_BILL_DELIBERATION_AREAS,
  DAY_01_SESSIONS,
  DAY_02_AFTERNOON_SESSIONS,
  DAY_02_MORNING_SESSIONS,
  DAY_03_SESSIONS,
  INAUGURATION_SESSIONS,
  INDIA_PORTFOLIOS,
  MANDATORY_PROGRAMME_DISCLAIMER,
  NDA_PORTFOLIOS,
  PARLIAMENTARY_GLOSSARY,
  VALEDICTORY_SESSIONS,
} from "@/config/programme-schedule";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import "@/components/review/structure.css";

export const Route = createFileRoute("/structure")({
  head: () => ({
    meta: [{ title: "Programme Schedule & Proceedings | Youth Democratic Summit" }],
  }),
  component: Structure,
});

const billStages = [
  {
    house: "Lok Sabha",
    title: "Introduce, debate and vote",
    text: "The Minister of Electronics and Information Technology introduces the Artificial Intelligence Regulation, National Security and Digital Sovereignty Bill, 2026. MPs debate its principles, examine clauses, and vote on admissible amendments. Only if passed does the Bill advance to the Rajya Sabha.",
    link: "lok-sabha",
  },
  {
    house: "Rajya Sabha",
    title: "Scrutinise the same bill",
    text: "The Council of States independently examines the Bill transmitted by the Lok Sabha, focusing on federal balance, State autonomy, and constitutional safeguards, before voting on amendments and final passage.",
    link: "rajya-sabha",
  },
  {
    house: "Bicameral Outcome",
    title: "Presidential assent or deadlock",
    text: "If both Houses pass the Bill in identical form, it becomes eligible for simulated Presidential consideration. A joint sitting is never automatic and requires separate constitutional authorisation.",
    link: "joint-sitting",
  },
] as const;

function BillJourney({ showAll }: { showAll: () => void }) {
  const [active, setActive] = useState(0);
  const stage = billStages[active] ?? billStages[0];
  return (
    <section className="bill-section" id="bill" aria-labelledby="bill-title">
      <div className="summit-width">
        <p className="summit-label">Official common legislative agenda</p>
        <h2 id="bill-title">
          Follow the <em>bill.</em>
        </h2>
        <p>
          The Artificial Intelligence Regulation, National Security and Digital Sovereignty Bill,
          2026
        </p>
        <div className="bill-map" style={{ "--stage": active } as React.CSSProperties}>
          <div className="bill-track" aria-hidden="true">
            <span>
              <FileText size={23} />
            </span>
          </div>
          <div className="bill-stages" role="group" aria-label="Bill stages">
            {billStages.map((entry, index) => (
              <button
                key={entry.house}
                type="button"
                aria-pressed={active === index}
                aria-controls="active-bill-stage"
                onClick={() => setActive(index)}
              >
                {entry.house}
              </button>
            ))}
          </div>
        </div>
        <div className="bill-paper" id="active-bill-stage" aria-live="polite">
          <p className="summit-label">{stage.house}</p>
          <h3>{stage.title}</h3>
          <p>{stage.text}</p>
          <a className="summit-text-link" href={`#${stage.link}`} onClick={showAll}>
            Read the session order
          </a>
        </div>
        <details className="order-detail">
          <summary>Major areas of legislative deliberation (10 contested provisions)</summary>
          <p>
            The Bill is an Ordinary Government Bill developed exclusively for the Youth Democratic
            Summit. Its passage is not predetermined; members may support certain provisions while
            opposing or amending others.
          </p>
          <ol>
            {AI_BILL_DELIBERATION_AREAS.map((area) => (
              <li key={area.title}>
                <strong>{area.title}:</strong> {area.description}
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}

const scheduleGroups = {
  preparation: DAY_01_SESSIONS,
  morning: DAY_02_MORNING_SESSIONS,
  inauguration: INAUGURATION_SESSIONS,
  afternoon: DAY_02_AFTERNOON_SESSIONS,
  council: DAY_03_SESSIONS,
  valedictory: VALEDICTORY_SESSIONS,
};
const daySections = {
  day1: ["preparation"],
  day2: ["morning", "inauguration", "afternoon"],
  day3: ["council", "valedictory"],
} as const;

function SessionIndex({ day }: { day: keyof typeof daySections }) {
  const entries = daySections[day].flatMap((group) =>
    scheduleGroups[group].map((session, i) => ({
      id: group + "-" + i,
      title: session.title,
      start: session.time.split(/\s+[–—-]\s+/)[0],
    })),
  );
  const [active, setActive] = useState("");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (changes) => {
        const seen = changes
          .filter((change) => change.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id);
      },
      { rootMargin: "-145px 0px -45% 0px" },
    );
    daySections[day].forEach((group) =>
      scheduleGroups[group].forEach((_, i) => {
        const target = document.getElementById(group + "-" + i);
        if (target) observer.observe(target);
      }),
    );
    return () => observer.disconnect();
  }, [day]);
  function jump(id: string) {
    const session = document.getElementById(id);
    if (!session) return;
    const section = session.closest("details");
    if (section) section.open = true;
    session.focus({ preventScroll: true });
    session.scrollIntoView({ block: "start" });
    setActive(id);
  }
  return (
    <nav className="programme-session-index" aria-label={day + " session index"}>
      <label htmlFor={day + "-jump"}>Session index</label>
      <select id={day + "-jump"} value={active} onChange={(e) => jump(e.target.value)}>
        <option value="">Choose a session</option>
        {entries.map((e) => (
          <option key={e.id} value={e.id}>
            {e.start} · {e.title}
          </option>
        ))}
      </select>
      <div className="programme-index-rows">
        {entries.map((e) => (
          <button
            key={e.id}
            type="button"
            aria-current={active === e.id ? "location" : undefined}
            onClick={() => jump(e.id)}
          >
            <span>{e.start}</span>
            {e.title}
          </button>
        ))}
      </div>
    </nav>
  );
}

function SessionOrderList({ group }: { group: keyof typeof scheduleGroups }) {
  return (
    <ol className="session-agenda">
      {scheduleGroups[group].map((s, i) => (
        <li key={`${s.time}-${s.title}`} id={group + "-" + i} tabIndex={-1}>
          <p className="summit-label" style={{ marginBottom: "0.25rem" }}>
            {s.time}
            {s.highlight ? ` · ${s.highlight}` : ""}
          </p>
          <strong style={{ display: "block", fontSize: "1.08rem", marginBottom: "0.45rem" }}>
            {s.title}
          </strong>
          {s.paragraphs.map((p, i) => (
            <p key={i} style={{ marginBottom: "0.5rem", lineHeight: 1.65 }}>
              {p}
            </p>
          ))}
          {s.quote && (
            <blockquote
              style={{
                borderLeft: "3px solid var(--brass)",
                paddingLeft: "0.85rem",
                margin: "0.5rem 0",
                fontStyle: "italic",
                opacity: 0.9,
              }}
            >
              {s.quote}
            </blockquote>
          )}
        </li>
      ))}
    </ol>
  );
}

function Structure() {
  const [selectedDay, setSelectedDay] = useState<"all" | "day1" | "day2" | "day3">("all");

  return (
    <ReviewShell name="structure-page">
      <PageIntro
        label="Parliamentary procedure · IST"
        title={
          <>
            <KineticText>How the</KineticText>{" "}
            <em>
              <KineticText>House sits.</KineticText>
            </em>
          </>
        }
        description="A comprehensive three-day simulation of the Lok Sabha and Rajya Sabha, following established Indian parliamentary procedures, timings, and rules of business."
      />

      <nav className="order-index" aria-label="Jump to a day or filter days" id="days">
        <div className="summit-width">
          <a
            href="#formation"
            onClick={() => setSelectedDay("day1")}
            aria-current={selectedDay === "day1" ? "location" : undefined}
          >
            Day 01 · Parliamentary Preparation
          </a>
          <a
            href="#lok-sabha"
            onClick={() => setSelectedDay("day2")}
            aria-current={selectedDay === "day2" ? "location" : undefined}
          >
            Day 02 · Lok Sabha
          </a>
          <a
            href="#rajya-sabha"
            onClick={() => setSelectedDay("day3")}
            aria-current={selectedDay === "day3" ? "location" : undefined}
          >
            Day 03 · Rajya Sabha
          </a>
          <a
            href="#bill"
            aria-current={selectedDay === "all" ? "location" : undefined}
            onClick={() => setSelectedDay("all")}
          >
            All 3 Days &amp; Bill Agenda
          </a>
          <Link to="/code-of-conduct">Code of Conduct</Link>
        </div>
      </nav>

      <BillJourney showAll={() => setSelectedDay("all")} />

      <div className="summit-width summit-content order-section">
        <p className="order-notice">
          All timings are in Indian Standard Time (IST). All ministerial papers required for the
          Laying of Papers in both Houses are prepared and provided exclusively by the YDS
          organising committee.
        </p>

        {/* DAY 01 */}
        {(selectedDay === "all" || selectedDay === "day1") && (
          <section className="order-paper" id="formation" aria-labelledby="day1-heading">
            <aside className="order-margin">
              <p className="summit-label">Day 01 · 28 January</p>
              <strong className="day-hours">09:00 AM – 12:00 PM IST</strong>
              <p style={{ fontSize: "0.9rem", opacity: 0.85 }}>
                Understanding democracy, accepting responsibility and beginning the parliamentary
                journey.
              </p>
              <SessionIndex day="day1" />
            </aside>
            <div className="order-proceedings">
              <h3 id="day1-heading">
                Parliamentary Orientation, Portfolio Allocation &amp; Oath-Taking Ceremony
              </h3>
              <p className="order-meta">All 125 Delegates · Assembly, Orientation &amp; Oath</p>

              <SessionOrderList group="preparation" />

              <details className="order-detail">
                <summary>NDA — Ruling Government (10 Leadership Portfolios)</summary>
                <ol>
                  {NDA_PORTFOLIOS.map((role) => (
                    <li key={role.number}>
                      <strong>
                        {role.number}. {role.title}:
                      </strong>{" "}
                      {role.paragraphs.join(" ")}
                    </li>
                  ))}
                </ol>
              </details>

              <details className="order-detail">
                <summary>
                  INDIA — Parliamentary Opposition (5 Leadership Positions per House)
                </summary>
                <ol>
                  {INDIA_PORTFOLIOS.map((role) => (
                    <li key={role.number}>
                      <strong>
                        {role.number}. {role.title}:
                      </strong>{" "}
                      {role.paragraphs.join(" ")}
                    </li>
                  ))}
                </ol>
              </details>
            </div>
          </section>
        )}

        {/* DAY 02 */}
        {(selectedDay === "all" || selectedDay === "day2") && (
          <section className="order-paper" id="lok-sabha" aria-labelledby="day2-heading">
            <aside className="order-margin">
              <p className="summit-label">Day 02 · 29 January</p>
              <strong className="day-hours">09:00 AM – 04:00 PM IST</strong>
              <p style={{ fontSize: "0.9rem", opacity: 0.85 }}>
                Representation, governmental accountability and legislative decision-making.
              </p>
              <SessionIndex day="day2" />
            </aside>
            <div className="order-proceedings">
              <h3 id="day2-heading">Lok Sabha — House of the People</h3>
              <p className="order-meta">
                75 MPs · Question Hour (09:30 AM) → Laying of Papers → Zero Hour → Inauguration
                (11:00 AM – 12:00 PM) → Bill Readings
              </p>

              <SessionOrderList group="morning" />

              <details className="order-detail" open>
                <summary>
                  Official Inauguration Ceremony (11:00 AM – 12:00 PM IST · House Temporarily
                  Adjourned)
                </summary>
                <p>
                  Separate from formal legislative business. The Lok Sabha reconvenes at 12:00 PM
                  IST.
                </p>
                <SessionOrderList group="inauguration" />
              </details>

              <div style={{ marginTop: "1.5rem" }}>
                <p className="order-meta">
                  Resumption of Lok Sabha Proceedings (12:00 PM – 04:00 PM IST)
                </p>
                <SessionOrderList group="afternoon" />
              </div>
            </div>
          </section>
        )}

        {/* DAY 03 */}
        {(selectedDay === "all" || selectedDay === "day3") && (
          <section className="order-paper" id="rajya-sabha" aria-labelledby="day3-heading">
            <aside className="order-margin">
              <p className="summit-label">Day 03 · 30 January</p>
              <strong className="day-hours">09:00 AM – 04:00 PM IST</strong>
              <p style={{ fontSize: "0.9rem", opacity: 0.85 }}>
                Federal representation, independent legislative scrutiny and constitutional
                deliberation.
              </p>
              <SessionIndex day="day3" />
            </aside>
            <div className="order-proceedings">
              <h3 id="day3-heading">Rajya Sabha — Council of States</h3>
              <p className="order-meta">
                50 MPs · Laying of Papers → Zero Hour (09:30 AM) → Question Hour (10:00 AM) →
                Independent Bill Scrutiny → Valedictory (02:00 PM – 04:00 PM)
              </p>

              <SessionOrderList group="council" />

              <details className="order-detail" open>
                <summary>Valedictory &amp; Award Ceremony (02:00 PM – 04:00 PM IST)</summary>
                <SessionOrderList group="valedictory" />
              </details>
            </div>
          </section>
        )}

        {/* GLOSSARY & JOINT SITTING */}
        <section className="order-paper" id="joint-sitting" aria-labelledby="glossary-heading">
          <aside className="order-margin">
            <p className="summit-label">Reference &amp; Glossary</p>
            <p style={{ fontSize: "0.9rem", opacity: 0.85 }}>
              Inspired by the Constitution of India, Digital Sansad, and the Rules of Procedure.
            </p>
          </aside>
          <div className="order-proceedings">
            <h3 id="glossary-heading">Parliamentary Terminology &amp; Bicameral Rules</h3>
            <p style={{ marginBottom: "1rem", lineHeight: 1.65 }}>
              {journey.jointSitting.triggerRule}
            </p>
            <details className="order-detail">
              <summary>Parliamentary Terminology (16 Key Terms)</summary>
              <ol>
                {PARLIAMENTARY_GLOSSARY.map((item) => (
                  <li key={item.term}>
                    <strong>{item.term}:</strong> {item.definition}
                  </li>
                ))}
              </ol>
            </details>
          </div>
        </section>

        <p className="order-disclaimer">{MANDATORY_PROGRAMME_DISCLAIMER}</p>
      </div>
    </ReviewShell>
  );
}
