import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { TeamApplication } from "@/components/review/TeamApplication";
import { useEvent } from "@/components/review/event-data";
import { eventDate, registrationDeadline } from "@/config/event";
import { YDS_CONFIG } from "@/config/yds";

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): { test?: true } =>
    search["test"] === true || search["test"] === "true" ? { test: true } : {},
  head: () => ({ meta: [{ title: "Team Registration | Youth Democratic Summit" }] }),
  component: Register,
});

function Register() {
  const { test } = Route.useSearch();
  const event = useEvent();
  const isTest = import.meta.env.DEV && test === true;
  const { teamSize, lsPerTeam, rsPerTeam } = YDS_CONFIG;
  return (
    <ReviewShell name="registration-page">
      <PageIntro
        label="Team applications"
        title={
          <>
            Register <em>your team.</em>
          </>
        }
        description={`One leader and four other delegates. Each accepted team of ${teamSize} has ${lsPerTeam} Lok Sabha seats and ${rsPerTeam} Rajya Sabha seats.`}
      />
      <div className="summit-width summit-content registration-layout">
        <aside aria-label="Registration information" className="registration-brief">
          <p className="summit-label">Application rules</p>
          <dl>
            <div>
              <dt>Fee</dt>
              <dd>Free</dd>
            </div>
            <div>
              <dt>Entry</dt>
              <dd>Selection-based</dd>
            </div>
            <div>
              <dt>Team size</dt>
              <dd>{teamSize} delegates</dd>
            </div>
            <div>
              <dt>Deadline</dt>
              <dd>
                {event.open
                  ? eventDate(registrationDeadline(event.record))
                  : "Fresh deadline to be announced"}
              </dd>
            </div>
          </dl>
          <Link to="/results" className="summit-text-link">
            Selection results
          </Link>
        </aside>
        <div>
          {!event.open && (
            <section className="summit-empty registration-notice">
              <p className="summit-label">Official registration closed</p>
              <h2>{event.postponed ? event.title : "Applications are closed"}</h2>
              <p>
                {event.postponed
                  ? event.message
                  : "Fresh applications will be accepted once the organising committee publishes an open registration window."}
              </p>
              {event.postponed && (
                <p>
                  Previous deadline: {YDS_CONFIG.registrationDeadline}. The October 2026 dates have
                  been superseded by the postponement notice.
                </p>
              )}
            </section>
          )}
          {isTest && (
            <p className="application-test-note">
              Local test mode. Use fictional details. Sample applications are saved on this machine
              only.
            </p>
          )}
          {import.meta.env.DEV && !isTest && (
            <Link to="/register" search={{ test: true }} className="summit-button test-start">
              Open local test form
            </Link>
          )}
          {(event.open || isTest) && <TeamApplication key={String(isTest)} local={isTest} />}
        </div>
      </div>
    </ReviewShell>
  );
}
