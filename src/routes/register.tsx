import { useEffect,useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ReviewShell } from "@/components/review/ReviewShell";
import chamber from "@/assets/parliament-chamber.jpg";
import { KineticText } from "@/components/review/KineticText";
import { TeamApplication } from "@/components/review/TeamApplication";
import { useEvent, usePublication } from "@/components/review/event-data";
import { eventDate, registrationDeadline } from "@/config/event";
import { YDS_CONFIG } from "@/config/yds";

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): { test?: boolean } =>
    search["test"] === true || search["test"] === "true" ? { test: true } : { test: false },
  head: () => ({
    meta: [{ title: "Team Registration & Accreditation | Youth Democratic Summit" }],
  }),
  component: Register,
});

function DeadlineClock({deadline}:{deadline:string}){
  const [now,setNow]=useState<number>();
  useEffect(()=>{setNow(Date.now());const id=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(id)},[]);
  if(!now)return null;
  const left=Math.max(0,Math.floor((Date.parse(deadline)-now)/1000));
  return <span role="timer" aria-live="off">{left ? `${Math.floor(left/86400)}d ${Math.floor(left/3600)%24}h ${Math.floor(left/60)%60}m ${left%60}s remaining` : "Registration closed"}</span>;
}
function Register() {
  const { test } = Route.useSearch();
  const event = useEvent();
  const released = usePublication().data?.resultsReleased;
  const isTest = import.meta.env.DEV && test === true;
  const { teamSize, lsPerTeam, rsPerTeam } = YDS_CONFIG;

  let noticeTitle = event.postponed ? event.title : "Registration is closed.";
  let noticeText = event.postponed
    ? event.message
    : "The organising team is not accepting new applications at this time.";
  const opensAt = event.info.opensAt;
  if (event.record.freshRegistrationStatus === "OPEN" && opensAt && Date.parse(opensAt) > Date.now() && ["SCHEDULED", "REGISTRATION_OPEN"].includes(event.record.eventStatus)) {
    noticeTitle = "Registration opens soon.";
    noticeText = "Team applications open on " + eventDate(opensAt) + " at " + new Date(opensAt).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Kolkata"}) + " IST.";
  }
  if (event.loading) {
    noticeTitle = "Checking registration status…";
    noticeText = "";
  } else if (event.unavailable) {
    noticeTitle = "Registration status is unavailable.";
    noticeText = "Please check again shortly.";
  }

  return (
    <ReviewShell name="registration-page">
      <header className="registration-cover">
        <div className="summit-width registration-cover-grid">
          <div className="registration-cover-copy">
            <span className="summit-label">{event.info.edition} · Team registration</span>
            <h1>
              <KineticText>The road to</KineticText>
              <br />
              <em>
                <KineticText>Parliament.</KineticText>
              </em>
            </h1>
            <p>
              Apply as a team of {teamSize} students, with {lsPerTeam} delegates in the Lok Sabha
              and {rsPerTeam} in the Rajya Sabha.
            </p>
            <p className="intake-venue">{event.record.revisedDates || YDS_CONFIG.datesShort} · {event.record.revisedVenue || event.info.venue}</p>
            {event.info.reporting && <p>{event.info.reporting}</p>}
            {event.open && <a className="intake-begin" href="#application-desk">Begin application <ArrowRight size={17}/></a>}
          </div>
          <figure className="registration-cover-photo">
            <img
              src={chamber}
              alt="Illustration of the parliamentary chamber"
              width="1920"
              height="1088"
            />
            <figcaption>Inside the House</figcaption>
          </figure>
        </div>
      </header>
      <div className="summit-width registration-container" id="application-desk">
        <div className="registration-meta">
          {!event.loading && !event.unavailable && (
            <span>
              Application deadline <strong>{eventDate(registrationDeadline(event.record))}</strong>
            </span>
          )}
          {(event.open || isTest) && <DeadlineClock deadline={registrationDeadline(event.record)}/>}
          {isTest && (
            <Link to="/register" search={{ test: !isTest }} className="summit-text-link">
              {isTest ? "Exit local preview" : "Preview the application"} <ArrowRight size={14} />
            </Link>
          )}
        </div>
        {isTest && (
          <p className="registration-preview-note">
            Local preview · Sample applications are saved on this computer.
          </p>
        )}
        {event.open || isTest ? (
          <TeamApplication key={String(isTest)} local={isTest} />
        ) : (
          <section className="registration-notice" aria-live="polite">
            <h2>{noticeTitle}</h2>
            {noticeText && <p>{noticeText}</p>}
            {released ? <Link className="summit-button summit-button-gold" to="/results">
              View results and allocations <ArrowRight size={16} />
            </Link> : <a className="summit-button summit-button-gold" href={"mailto:" + event.info.contact}>Contact the organising team</a>}
          </section>
        )}
      </div>
    </ReviewShell>
  );
}
