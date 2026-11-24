import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock, Info } from "lucide-react";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { TeamApplication } from "@/components/review/TeamApplication";
import { useEvent } from "@/components/review/event-data";
import { eventDate, registrationDeadline } from "@/config/event";
import { YDS_CONFIG } from "@/config/yds";

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): { test?: boolean } =>
    search["test"] === true || search["test"] === "true" ? { test: true } : { test: false },
  head: () => ({ meta: [{ title: "Team Registration & Accreditation | Youth Democratic Summit" }] }),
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
        label="Accreditation & Enrolment"
        title={
          <>
            Register <em>your delegation.</em>
          </>
        }
        description={`Collegiate delegations of ${teamSize} members represent recognized parliamentary parties across the Lok Sabha (${lsPerTeam} seats) and Rajya Sabha (${rsPerTeam} seats).`}
      />

      <div className="summit-width registration-container">
        {/* Navigation & Status Breadcrumb */}
        <div style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <Link to="/" className="summit-text-link" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <ArrowLeft size={16} /> Return to Summit Home
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
              Deadline: {event.open ? eventDate(registrationDeadline(event.record)) : "11th October 2026 (Closed)"}
            </span>
            {import.meta.env.DEV && (
              <Link
                to="/register"
                search={{ test: !isTest }}
                className="summit-button"
                style={{ minHeight: "36px", padding: "0.3rem 0.75rem", fontSize: "0.78rem" }}
              >
                {isTest ? "Exit Test Mode" : "Preview Open Form (Test Mode)"}
              </Link>
            )}
          </div>
        </div>

        {/* Public Status Notice when Official Registration is Closed */}
        {!event.open && !isTest && (
          <div className="summit-empty registration-closed-box" style={{ marginBottom: "2rem", borderLeft: "4px solid #f59e0b", borderRadius: "6px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.85rem" }}>
              <Clock size={24} style={{ color: "#f59e0b", flexShrink: 0, marginTop: "2px" }} />
              <div>
                <h3 style={{ margin: "0 0 0.4rem", fontFamily: "Poppins, sans-serif", fontSize: "1.2rem" }}>
                  Official Public Registration Has Closed
                </h3>
                <p style={{ margin: "0 0 0.8rem", fontSize: "0.92rem", color: "#475569", lineHeight: 1.6 }}>
                  The formal submission deadline for collegiate team applications was 11th October 2026.
                  The organizing committee is actively reviewing submitted delegation dossiers.
                </p>
                <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
                  <Link to="/results" className="summit-text-link">
                    Check Selection Results & Party Allotments →
                  </Link>
                  <Link
                    to="/register"
                    search={{ test: true }}
                    className="summit-button summit-button-gold"
                    style={{ minHeight: "38px", padding: "0.4rem 0.9rem", fontSize: "0.8rem" }}
                  >
                    Explore Redesigned Form (Test Mode Preview)
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Test Mode Banner */}
        {isTest && (
          <div
            style={{
              padding: "0.85rem 1.25rem",
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderRadius: "6px",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              fontSize: "0.85rem",
              color: "#1e40af",
            }}
          >
            <Info size={18} style={{ flexShrink: 0 }} />
            <span>
              <strong>Local Review Preview Mode Active.</strong> You are reviewing the live interactive
              3-step registration form. Test applications are saved locally to <code>.yds-preview.local/</code> and will not affect production.
            </span>
          </div>
        )}

        {/* Render Application Form and Live Pass */}
        {(event.open || isTest) && <TeamApplication key={String(isTest)} local={isTest} />}
      </div>
    </ReviewShell>
  );
}
