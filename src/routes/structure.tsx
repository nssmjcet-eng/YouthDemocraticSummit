import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useState } from "react";
import { PARLIAMENTARY_JOURNEY_CONFIG as journey } from "@/config/parliamentaryJourney";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { useEvent } from "@/components/review/event-data";
import "@/components/review/structure.css";

export const Route = createFileRoute("/structure")({
  head: () => ({ meta: [{ title: "Summit Structure & Proceedings | Youth Democratic Summit" }] }),
  component: Structure,
});

const days = [
  { id: "formation", house: "All delegates", title: "Oath & government formation" },
  { id: "lok-sabha", house: "Lok Sabha", title: "Lok Sabha sitting" },
  { id: "rajya-sabha", house: "Rajya Sabha", title: "Rajya Sabha scrutiny" },
] as const;

const billStages = [
  {
    house: "Lok Sabha",
    title: "Introduce, debate and vote",
    text: "The Minister introduces the bill. MPs debate its clauses and may move admissible amendments. The bill advances to the Rajya Sabha only if the Lok Sabha passes it.",
    link: "lok-sabha",
  },
  {
    house: "Rajya Sabha",
    title: "Scrutinise the same bill",
    text: "The second House considers the text passed by the Lok Sabha. MPs examine its effects, debate changes and vote. Agreement by both Houses completes the passage.",
    link: "rajya-sabha",
  },
  {
    house: "Joint Sitting",
    title: "Resolve a qualifying deadlock",
    text: journey.jointSitting.triggerRule,
    link: "joint-sitting",
  },
] as const;

function BillJourney() {
  const [active, setActive] = useState(0);
  const stage = billStages[active] ?? billStages[0];
  return (
    <section className="bill-section" id="bill" aria-labelledby="bill-title">
      <div className="summit-width">
        <p className="summit-label">Legislative journey</p>
        <h2 id="bill-title">
          Follow the <em>bill.</em>
        </h2>
        <p>{journey.centralBill.officialTitle}</p>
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
          <a className="summit-text-link" href={`#${stage.link}`}>
            Read the session order
          </a>
        </div>
        <details className="order-detail">
          <summary>Bill agenda and policy priorities</summary>
          <p>{journey.centralBill.centralQuestion}</p>
          <ul>
            {journey.centralBill.pillars.map((pillar) => (
              <li key={pillar.title}>
                <strong>{pillar.title}</strong> {pillar.desc}
              </li>
            ))}
          </ul>
          <p>{journey.centralBill.legalPanel.description}</p>
        </details>
      </div>
    </section>
  );
}

function Structure() {
  const event = useEvent();
  const showOriginalSchedule = !event.postponed && !event.record?.revisedDates;
  return (
    <ReviewShell name="structure-page">
      <PageIntro
        label="Parliamentary procedure"
        title={
          <>
            How the <em>House sits.</em>
          </>
        }
        description="Follow the Youth Employment, Skills & Opportunities Bill from its introduction to the final vote."
      />
      <nav className="order-index" aria-label="Jump to a day or session">
        <div className="summit-width">
          {days.map((day, i) => (
            <a key={day.id} href={`#${day.id}`}>
              Day {i + 1} · {day.house}
            </a>
          ))}
          <a href="#joint-sitting">Joint Sitting</a>
        </div>
      </nav>
      <BillJourney />
      <section className="summit-width summit-content order-section" id="days">
        <p className="summit-label">Delegate schedule</p>
        <h2>Order of business</h2>
        {event.postponed && (
          <p className="order-notice">
            The October 2026 schedule was postponed. Use the order below to prepare while NSS MJCET
            confirms revised dates, timings and venues.
          </p>
        )}
        {!event.postponed && event.record?.revisedDates && (
          <p className="order-notice">
            Revised summit dates: {event.record.revisedDates}. Check the organiser’s notice for
            session timings.
          </p>
        )}
        {days.map((heading, index) => {
          const day = journey.threeDays[index];
          if (!day) return null;
          const procedure =
            index === 1
              ? journey.lokSabhaProcedure.flow
              : index === 2
                ? journey.rajyaSabhaProcedure.flow
                : null;
          return (
            <article key={heading.id} className="order-paper" id={heading.id}>
              <div className="order-margin">
                <span className="summit-label">Day {index + 1}</span>
                <p>{heading.house}</p>
              </div>
              <div className="order-proceedings">
                <h3>{heading.title}</h3>
                <p className="order-meta">
                  {day.mpsCount}
                  {showOriginalSchedule ? ` · ${day.date} · ${day.time} · ${day.venue}` : ""}
                </p>
                <ol>
                  {day.mainActivities.map((activity) => (
                    <li key={activity}>{activity}</li>
                  ))}
                </ol>
                {procedure && (
                  <details className="order-detail">
                    <summary>Full procedural order</summary>
                    <ol>
                      {procedure.map(({ title, desc }) => (
                        <li key={title}>
                          <strong>{title}</strong> {desc}
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </div>
            </article>
          );
        })}
        <article className="order-paper" id="joint-sitting">
          <div className="order-margin">
            <span className="summit-label">If required</span>
            <p>Both Houses</p>
          </div>
          <div className="order-proceedings">
            <h3>Simulated Joint Sitting</h3>
            <p className="order-meta">{journey.jointSitting.composition}</p>
            <p>{journey.jointSitting.triggerRule}</p>
            <details className="order-detail">
              <summary>Joint Sitting order of business</summary>
              <ol>
                {journey.jointSitting.sequence.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </details>
          </div>
        </article>
        <p className="order-disclaimer">{journey.proceduralDisclaimer}</p>
      </section>
    </ReviewShell>
  );
}
