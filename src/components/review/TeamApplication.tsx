import { Link } from "@tanstack/react-router";
import { Check, ChevronDown, ChevronUp, Edit3, Landmark, Scale, ShieldCheck } from "lucide-react";
import { useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import {
  declarations,
  leaderDetails,
  memberDetails,
  platformDetails,
  registrationSchema,
  strongestAreas,
  yearOptions,
  type RegistrationInput,
} from "@/config/registration";
import { YDS_CONFIG } from "@/config/yds";
import { submitTeamApplication } from "@/functions/public";
import { submitLocalApplication } from "@/functions/local-registration";
import "./register.css";

type Draft = Omit<RegistrationInput, "experience" | "recommendation"> & {
  experience: Omit<RegistrationInput["experience"], "hasNssMjcetMun"> & {
    hasNssMjcetMun: boolean | null;
  };
  recommendation: { hasRecommendation: boolean | null; recommenderName: string };
};

const blank: Draft = {
  temporaryTeamName: "",
  applicationEmail: "",
  teamLeader: {
    fullName: "",
    email: "",
    contactNumber: "",
    collegeName: "",
    yearOfStudy: "1st Year",
    courseBranch: "",
    yearOfStudyOther: "",
  },
  members: Array.from({ length: YDS_CONFIG.teamSize - 1 }, () => ({
    fullName: "",
    contactNumber: "",
    email: "",
    college: "",
    yearOfStudy: "",
    courseBranch: "",
  })),
  experience: { hasNssMjcetMun: null, munEventDetails: "", strongestAreas: [] },
  recommendation: { hasRecommendation: null, recommenderName: "" },
  politicalAgenda: "",
  declarations: { teamDeclaration: false, teamLeaderConfirmation: false },
};

const steps = ["Team & Leader", "Delegates & Platform", "Review & Accreditation"] as const;
type Errors = Record<string, string>;

function Field({
  name,
  label,
  children,
  errors,
}: {
  name: string;
  label: string;
  children: ReactNode;
  errors: Errors;
}) {
  return (
    <div className="application-field">
      <label htmlFor={name}>{label}</label>
      {children}
      {errors[name] && (
        <span className="application-field-error" id={`${name}-error`}>
          {errors[name]}
        </span>
      )}
    </div>
  );
}

const subscribeToHydration = () => () => undefined;

export function TeamApplication({ local }: { local: boolean }) {
  const formId = useId();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );

  const [draft, setDraft] = useState(blank);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [mobilePassExpanded, setMobilePassExpanded] = useState(false);

  const heading = useRef<HTMLHeadingElement>(null);
  const submittingRef = useRef(false);
  const requestId = useRef("");
  const errorSummary = useRef<HTMLParagraphElement>(null);

  const change = (next: Draft) => {
    requestId.current = "";
    setDraft(next);
  };

  const leader = draft.teamLeader;
  const setLeader = <K extends keyof typeof leader>(key: K, value: (typeof leader)[K]) =>
    change({ ...draft, teamLeader: { ...leader, [key]: value } });

  // Calculate completed delegates (leader + members who have name and phone)
  const isLeaderComplete = Boolean(leader.fullName.trim() && leader.contactNumber.trim());
  const completedMembersCount =
    (isLeaderComplete ? 1 : 0) +
    draft.members.filter((m) => m.fullName.trim().length > 0 && m.contactNumber.trim().length > 0).length;

  function goTo(index: number) {
    setStep(index);
    setErrors({});
    setServerError("");
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }

  function textField(
    name: string,
    label: string,
    value: string,
    update: (next: string) => void,
    type = "text",
    placeholder = ""
  ) {
    return (
      <Field name={name} label={label} errors={errors}>
        <input
          id={name}
          type={type}
          value={value}
          onChange={(e) => update(e.target.value)}
          maxLength={240}
          placeholder={placeholder}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
          autoComplete={type === "email" ? "email" : type === "tel" ? "tel" : "on"}
        />
      </Field>
    );
  }

  function fillExample() {
    const suffix = Math.floor(1000 + Math.random() * 9000).toString();
    change({
      ...blank,
      temporaryTeamName: `National Pragati Morcha ${suffix}`,
      applicationEmail: `delegation-${suffix}@mjcollege.ac.in`,
      teamLeader: {
        ...blank.teamLeader,
        fullName: "Syed Rehan Ahmed",
        email: `leader-${suffix}@mjcollege.ac.in`,
        contactNumber: "9876543210",
        collegeName: "Muffakham Jah College of Engineering and Technology",
        courseBranch: "Computer Science and Engineering",
        yearOfStudy: "3rd Year",
      },
      members: [
        {
          fullName: "Ananya Sharma",
          contactNumber: "9876543211",
          email: "ananya.s@example.edu",
          college: "Muffakham Jah College of Engineering and Technology",
          courseBranch: "Information Technology",
          yearOfStudy: "3rd Year",
        },
        {
          fullName: "Mohammed Farhan",
          contactNumber: "9876543212",
          email: "farhan.m@example.edu",
          college: "Osmania University College of Engineering",
          courseBranch: "Mechanical Engineering",
          yearOfStudy: "2nd Year",
        },
        {
          fullName: "Pooja Reddy",
          contactNumber: "9876543213",
          email: "pooja.r@example.edu",
          college: "Chaitanya Bharathi Institute of Technology",
          courseBranch: "Civil Engineering",
          yearOfStudy: "3rd Year",
        },
        {
          fullName: "Vikramaditya Joshi",
          contactNumber: "9876543214",
          email: "vikram.j@example.edu",
          college: "Vasavi College of Engineering",
          courseBranch: "Electronics and Communication",
          yearOfStudy: "4th Year",
        },
      ],
      experience: {
        hasNssMjcetMun: true,
        munEventDetails: "MJCET Model United Nations 2025 (Delegate of India, DISEC)",
        strongestAreas: ["Parliamentary Debate", "Policy Formulation", "Research"],
      },
      politicalAgenda:
        "Our delegation champions the National Technology & Vocational Empowerment Bill 2026. We advocate for mandatory state-backed engineering apprenticeships, decentralized renewable grid subsidies for rural districts, and stringent parliamentary oversight over algorithmic data privacy.",
      recommendation: { hasRecommendation: true, recommenderName: "NSS MJCET Executive Board" },
      declarations: { teamDeclaration: true, teamLeaderConfirmation: true },
    });
    goTo(0);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    // Step 0 validation: leaderDetails
    if (step === 0) {
      const res = leaderDetails.safeParse(draft);
      if (!res.success) {
        const issues = res.error.issues ?? [];
        setErrors(Object.fromEntries(issues.map((i) => [i.path.join("."), i.message])));
        requestAnimationFrame(() => errorSummary.current?.focus());
        return;
      }
      goTo(1);
      return;
    }

    // Step 1 validation: memberDetails + platformDetails
    if (step === 1) {
      const mRes = memberDetails.safeParse(draft);
      const pRes = platformDetails.safeParse(draft);
      if (!mRes.success || !pRes.success) {
        const issues = [...(mRes.error?.issues ?? []), ...(pRes.error?.issues ?? [])];
        setErrors(Object.fromEntries(issues.map((i) => [i.path.join("."), i.message])));
        requestAnimationFrame(() => errorSummary.current?.focus());
        return;
      }
      goTo(2);
      return;
    }

    // Step 2 validation: declarations & final full schema
    const dRes = declarations.safeParse(draft);
    if (!dRes.success) {
      const issues = dRes.error.issues ?? [];
      setErrors(Object.fromEntries(issues.map((i) => [i.path.join("."), i.message])));
      requestAnimationFrame(() => errorSummary.current?.focus());
      return;
    }

    requestId.current ||= crypto.randomUUID();
    const payload = registrationSchema.safeParse({ ...draft, requestId: requestId.current });
    if (!payload.success) {
      setServerError("Please review and complete all required sections before submitting.");
      return;
    }

    setServerError("");
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const saved = local
        ? await submitLocalApplication({ data: payload.data })
        : await submitTeamApplication({ data: payload.data });
      if (!saved.applicationId) throw new Error("Missing application reference");
      setReceipt(saved.applicationId);
      requestAnimationFrame(() => heading.current?.focus());
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setServerError(
        message.includes("DUPLICATE")
          ? "An application already exists for this team leader email."
          : message.includes("REGISTRATION_")
            ? "Official public registration is currently closed."
            : "The application could not be saved. Your entries are preserved. Try submitting again."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // Live Delegate Pass Component
  const LiveDelegatePass = () => (
    <div className="live-delegate-pass" aria-label="Official Live Delegate Accreditation Pass">
      <div className="pass-strap" aria-hidden="true">
        <div className="pass-lanyard-loop" />
        <div className="pass-metallic-clip" />
      </div>

      <div className="pass-card">
        <div className="pass-header">
          <div className="pass-branding">
            <span className="pass-org">NSS MJCET PRESENTS</span>
            <span className="pass-title">YOUTH DEMOCRATIC SUMMIT ’26</span>
          </div>
          <span className="pass-badge-type">DELEGATE PASS</span>
        </div>

        <div className="pass-chamber-visual">
          <div className="pass-seal" aria-hidden="true">
            <ShieldCheck size={28} />
          </div>
          <div className="pass-details">
            <span className="pass-field-label">TEAM DELEGATION</span>
            <h4 className="pass-team-name">
              {draft.temporaryTeamName.trim() || "Temporary Delegation"}
            </h4>
            <span className="pass-college">
              {leader.collegeName.trim() || "Educational Institution"}
            </span>
          </div>
        </div>

        {/* Seat Allocation Lights with Animation */}
        <div className="pass-seat-allocation">
          <div className="pass-allocation-header">
            <span>PARLIAMENTARY SEATS</span>
            <strong>{completedMembersCount} of 5 Accredited</strong>
          </div>

          <div className="pass-seat-markers" aria-hidden="true">
            {/* Lok Sabha 3 seats */}
            <div className="seat-subgroup">
              <span className="seat-group-label"><Landmark size={12} /> Lok Sabha (3)</span>
              <div className="seat-pills">
                {[0, 1, 2].map((idx) => {
                  const isLit = completedMembersCount > idx;
                  return (
                    <div
                      key={idx}
                      className={`seat-pill seat-ls ${isLit ? "is-lit" : ""}`}
                      title={`Lok Sabha Seat ${idx + 1}`}
                    >
                      <span className="seat-dot" />
                      <small>LS-{idx + 1}</small>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rajya Sabha 2 seats */}
            <div className="seat-subgroup">
              <span className="seat-group-label"><Scale size={12} /> Rajya Sabha (2)</span>
              <div className="seat-pills">
                {[3, 4].map((idx) => {
                  const isLit = completedMembersCount > idx;
                  return (
                    <div
                      key={idx}
                      className={`seat-pill seat-rs ${isLit ? "is-lit" : ""}`}
                      title={`Rajya Sabha Seat ${idx - 2}`}
                    >
                      <span className="seat-dot" />
                      <small>RS-{idx - 2}</small>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="pass-footer">
          <div className="pass-qr-mock" aria-hidden="true">
            <div className="pass-barcode-lines">
              <span /><span /><span /><span /><span /><span /><span /><span />
            </div>
            <span className="pass-security-id">
              AUTH-2026-{(leader.fullName ? leader.fullName.slice(0, 3).toUpperCase() : "YDS")}
            </span>
          </div>
          <span className="pass-official-seal">CONFIRMED ALLOTMENT</span>
        </div>
      </div>
    </div>
  );

  if (receipt) {
    return (
      <section className="application-receipt" aria-live="polite">
        <div className="receipt-icon-wrap">
          <Check size={44} aria-hidden="true" />
        </div>
        <h2 ref={heading} tabIndex={-1}>
          {local ? "Test Application Saved Locally" : "Application Received"}
        </h2>
        <p className="receipt-reference">
          {draft.temporaryTeamName} · Ref: <strong>{receipt}</strong>
        </p>

        <div className="receipt-important-notice">
          <strong>Important distinction:</strong>
          <p>
            <strong>Application Received ≠ Team Selected.</strong> Your delegation dossier has been
            logged into the official review register. Selection results and parliamentary party
            allotments will be published separately on the Results page after screening.
          </p>
        </div>

        <div className="receipt-actions">
          <Link to="/results" className="summit-button summit-button-gold">
            View Selection Results
          </Link>
          <Link to="/" className="summit-button">
            Return to Homepage
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="application-experience-grid">
      {/* Mobile Compact Pass Summary (Expandable) */}
      <div className="mobile-pass-summary-banner">
        <button
          type="button"
          className="mobile-pass-toggle"
          onClick={() => setMobilePassExpanded((p) => !p)}
          aria-expanded={mobilePassExpanded}
        >
          <div className="mobile-pass-toggle-left">
            <ShieldCheck size={18} className="text-amber-500" />
            <span>
              <strong>{draft.temporaryTeamName.trim() || "Delegate Pass"}</strong> ·{" "}
              {completedMembersCount} of 5 Seats Filled
            </span>
          </div>
          {mobilePassExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {mobilePassExpanded && (
          <div className="mobile-pass-expanded-view">
            <LiveDelegatePass />
          </div>
        )}
      </div>

      {/* Wider Left Column: Step-by-Step Form */}
      <section
        className="application-panel"
        aria-label={local ? "Local test team application" : "Official team application"}
      >
        <div className="application-top">
          <div>
            <span className="summit-label">
              {local ? "LOCAL TEST PREVIEW" : "OFFICIAL REGISTRATION"}
            </span>
            <p className="application-rules-summary">
              Free entry · Selection-based · 5 delegates per team (3 Lok Sabha + 2 Rajya Sabha)
            </p>
          </div>
          {local && (
            <button
              className="fill-sample-btn"
              type="button"
              onClick={fillExample}
              disabled={!hydrated || submitting}
            >
              Fill Sample Team Data
            </button>
          )}
        </div>

        {/* 3 Step Indicator */}
        <ol className="application-steps">
          {steps.map((label, index) => (
            <li
              key={label}
              aria-current={step === index ? "step" : undefined}
              data-complete={step > index}
              onClick={() => {
                if (index < step) goTo(index);
              }}
              style={{ cursor: index < step ? "pointer" : "default" }}
            >
              <span className="step-num">{step > index ? <Check size={14} className="inline-icon" /> : index + 1}</span>
              <span className="step-label">{label}</span>
            </li>
          ))}
        </ol>

        <form onSubmit={submit} noValidate aria-busy={!hydrated || submitting} id={formId}>
          <fieldset className="application-form-fields" disabled={!hydrated || submitting}>
            <div className="step-heading-row">
              <h2 tabIndex={-1} ref={heading}>
                Step {step + 1}: {steps[step]}
              </h2>
            </div>

            {Object.keys(errors).length > 0 && (
              <p tabIndex={-1} ref={errorSummary} className="application-alert" role="alert">
                Please complete or correct the highlighted fields before proceeding.
              </p>
            )}

            {serverError && (
              <p className="application-alert application-server-alert" role="alert">
                {serverError}
              </p>
            )}

            {/* STEP 0: Team & Leader Details */}
            {step === 0 && (
              <div className="application-step-content">
                <div className="application-grid">
                  {textField(
                    "temporaryTeamName",
                    "Temporary Team Name / Identifier *",
                    draft.temporaryTeamName,
                    (v) => change({ ...draft, temporaryTeamName: v }),
                    "text",
                    "e.g. Democratic Alliance Hyderabad"
                  )}
                  {textField(
                    "applicationEmail",
                    "Primary Application Email *",
                    draft.applicationEmail,
                    (v) => change({ ...draft, applicationEmail: v }),
                    "email",
                    "e.g. delegation@college.edu"
                  )}
                  {textField(
                    "teamLeader.fullName",
                    "Team Leader’s Full Name (as per College ID) *",
                    leader.fullName,
                    (v) => setLeader("fullName", v),
                    "text",
                    "e.g. Ayesha Siddiqua"
                  )}
                  {textField(
                    "teamLeader.email",
                    "Leader’s Email *",
                    leader.email,
                    (v) => setLeader("email", v),
                    "email",
                    "e.g. ayesha.s@college.edu"
                  )}
                  {textField(
                    "teamLeader.contactNumber",
                    "Leader’s WhatsApp Contact Number *",
                    leader.contactNumber,
                    (v) => setLeader("contactNumber", v),
                    "tel",
                    "10-digit mobile number"
                  )}
                  {textField(
                    "teamLeader.collegeName",
                    "College / Educational Institution *",
                    leader.collegeName,
                    (v) => setLeader("collegeName", v),
                    "text",
                    "e.g. Muffakham Jah College of Engineering & Technology"
                  )}
                  <Field name="teamLeader.yearOfStudy" label="Year of Study *" errors={errors}>
                    <select
                      id="teamLeader.yearOfStudy"
                      value={leader.yearOfStudy}
                      onChange={(e) => {
                        const year = yearOptions.find((o) => o === e.target.value);
                        if (year) setLeader("yearOfStudy", year);
                      }}
                    >
                      {yearOptions.map((year) => (
                        <option key={year}>{year}</option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    name="teamLeader.courseBranch"
                    label="Course / Branch of Study (Optional)"
                    errors={errors}
                  >
                    <input
                      id="teamLeader.courseBranch"
                      type="text"
                      value={leader.courseBranch ?? ""}
                      onChange={(e) => setLeader("courseBranch", e.target.value)}
                      placeholder="e.g. B.E. Computer Science"
                    />
                  </Field>
                </div>

                <div className="application-nav-actions">
                  <span />
                  <button type="submit" className="summit-button summit-button-gold">
                    Next: Add Delegates →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 1: Delegates & Platform */}
            {step === 1 && (
              <div className="application-step-content">
                <div className="members-progress-banner">
                  <span className="summit-label">TEAM COMPOSITION</span>
                  <h3>Additional Delegates (Members 2 to 5)</h3>
                  <p>
                    A full summit team requires exactly 5 members. The Leader is Member 1. Please
                    provide the details of the remaining 4 delegates.
                  </p>
                </div>

                <div className="members-accordion-list">
                  {draft.members.map((member, index) => {
                    const memberNum = index + 2;
                    const update = (key: keyof typeof member, value: string) =>
                      change({
                        ...draft,
                        members: draft.members.map((entry, i) =>
                          i === index ? { ...entry, [key]: value } : entry
                        ),
                      });

                    return (
                      <div key={index} className="member-card-section">
                        <div className="member-card-header">
                          <span className="member-num-badge">DELEGATE {memberNum}</span>
                          <span className="member-assigned-house">
                            {index < 2 ? "Lok Sabha Delegate" : "Rajya Sabha Delegate"}
                          </span>
                        </div>

                        <div className="application-grid">
                          {textField(
                            `members.${index}.fullName`,
                            `Delegate ${memberNum} Full Name *`,
                            member.fullName,
                            (v) => update("fullName", v),
                            "text",
                            "Full name as on ID"
                          )}
                          {textField(
                            `members.${index}.contactNumber`,
                            `Delegate ${memberNum} WhatsApp Number *`,
                            member.contactNumber,
                            (v) => update("contactNumber", v),
                            "tel",
                            "10-digit phone number"
                          )}
                          {textField(
                            `members.${index}.email`,
                            `Delegate ${memberNum} Email (Optional)`,
                            member.email ?? "",
                            (v) => update("email", v),
                            "email",
                            "name@example.com"
                          )}
                          {textField(
                            `members.${index}.college`,
                            `Delegate ${memberNum} College (Optional)`,
                            member.college ?? "",
                            (v) => update("college", v),
                            "text",
                            "Leave empty if same college"
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Team Platform & Political Agenda Section */}
                <div className="team-platform-section">
                  <div className="members-progress-banner" style={{ marginTop: "2rem" }}>
                    <span className="summit-label">SUMMIT PLATFORM</span>
                    <h3>Experience & Ideological Agenda</h3>
                  </div>

                  <fieldset className="application-choice">
                    <legend>Has any team member participated in NSS MJCET MUN before? *</legend>
                    <div className="radio-group-row">
                      {[true, false].map((opt) => (
                        <label key={String(opt)} className="radio-label">
                          <input
                            type="radio"
                            name="hasNssMjcetMun"
                            checked={draft.experience.hasNssMjcetMun === opt}
                            onChange={() =>
                              change({
                                ...draft,
                                experience: { ...draft.experience, hasNssMjcetMun: opt },
                              })
                            }
                          />
                          <span>{opt ? "Yes, participated" : "No, first time"}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div className="skills-checklist-wrap">
                    <label className="field-group-label">
                      Select your team's strongest areas of competence (Select all that apply):
                    </label>
                    <div className="skills-checkbox-grid">
                      {strongestAreas.map((skill) => {
                        const checked = draft.experience.strongestAreas.includes(skill);
                        return (
                          <label key={skill} className={`skill-chip ${checked ? "is-checked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...draft.experience.strongestAreas, skill]
                                  : draft.experience.strongestAreas.filter((s) => s !== skill);
                                change({
                                  ...draft,
                                  experience: { ...draft.experience, strongestAreas: next },
                                });
                              }}
                            />
                            <span>{skill}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <Field
                    name="politicalAgenda"
                    label="Political Agenda / National Policy Focus (Recommended 100-300 words) *"
                    errors={errors}
                  >
                    <textarea
                      id="politicalAgenda"
                      rows={5}
                      value={draft.politicalAgenda}
                      onChange={(e) => change({ ...draft, politicalAgenda: e.target.value })}
                      placeholder="Outline the national issues, legislative priorities, or policy reforms your delegation intends to champion on the floor of Parliament..."
                    />
                    <div className="word-count-indicator">
                      Word count:{" "}
                      <strong>
                        {draft.politicalAgenda.trim()
                          ? draft.politicalAgenda.trim().split(/\s+/).length
                          : 0}
                      </strong>{" "}
                      words
                    </div>
                  </Field>
                </div>

                <div className="application-nav-actions">
                  <button
                    type="button"
                    className="summit-button"
                    onClick={() => goTo(0)}
                  >
                    ← Back to Leader
                  </button>
                  <button type="submit" className="summit-button summit-button-gold">
                    Next: Review & Submit →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Review & Submit */}
            {step === 2 && (
              <div className="application-step-content">
                <div className="review-summary-container">
                  {/* Summary Card 1: Team & Leader */}
                  <div className="review-section-card">
                    <div className="review-card-head">
                      <h4>01 // Team & Leader</h4>
                      <button
                        type="button"
                        className="review-edit-btn"
                        onClick={() => goTo(0)}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                    </div>
                    <dl className="review-dl">
                      <div>
                        <dt>Team Name</dt>
                        <dd>{draft.temporaryTeamName}</dd>
                      </div>
                      <div>
                        <dt>Application Email</dt>
                        <dd>{draft.applicationEmail}</dd>
                      </div>
                      <div>
                        <dt>Leader Name</dt>
                        <dd>{leader.fullName}</dd>
                      </div>
                      <div>
                        <dt>Leader Phone</dt>
                        <dd>{leader.contactNumber}</dd>
                      </div>
                      <div>
                        <dt>College</dt>
                        <dd>{leader.collegeName}</dd>
                      </div>
                      <div>
                        <dt>Year & Branch</dt>
                        <dd>
                          {leader.yearOfStudy}
                          {leader.courseBranch ? ` · ${leader.courseBranch}` : ""}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Summary Card 2: Delegates */}
                  <div className="review-section-card">
                    <div className="review-card-head">
                      <h4>02 // Parliamentary Delegation (5 Members)</h4>
                      <button
                        type="button"
                        className="review-edit-btn"
                        onClick={() => goTo(1)}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                    </div>
                    <ul className="review-delegates-list">
                      <li>
                        <strong>Member 1 (Leader):</strong> {leader.fullName} ({leader.contactNumber})
                      </li>
                      {draft.members.map((m, idx) => (
                        <li key={idx}>
                          <strong>Member {idx + 2}:</strong> {m.fullName || "Unspecified"} (
                          {m.contactNumber || "No phone"})
                          {m.college && m.college !== leader.collegeName ? ` — ${m.college}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Summary Card 3: Platform & Agenda */}
                  <div className="review-section-card">
                    <div className="review-card-head">
                      <h4>03 // Platform & Agenda</h4>
                      <button
                        type="button"
                        className="review-edit-btn"
                        onClick={() => goTo(1)}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                    </div>
                    <div className="review-platform-text">
                      <p>
                        <strong>Strongest Areas:</strong>{" "}
                        {draft.experience.strongestAreas.join(", ") || "None selected"}
                      </p>
                      <p>
                        <strong>Policy Agenda:</strong> {draft.politicalAgenda}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Declarations */}
                <div className="review-declarations-wrap">
                  <span className="summit-label">OFFICIAL DECLARATIONS</span>
                  <label className="declaration-checkbox-label">
                    <input
                      type="checkbox"
                      checked={draft.declarations.teamDeclaration}
                      onChange={(e) =>
                        change({
                          ...draft,
                          declarations: {
                            ...draft.declarations,
                            teamDeclaration: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>
                      I declare that all five delegation members are bona fide collegiate students
                      and agree to abide by the official Rules of Parliamentary Procedure and Code of
                      Conduct of the Youth Democratic Summit.
                    </span>
                  </label>
                  {errors["declarations.teamDeclaration"] && (
                    <p className="application-field-error">
                      {errors["declarations.teamDeclaration"]}
                    </p>
                  )}

                  <label className="declaration-checkbox-label">
                    <input
                      type="checkbox"
                      checked={draft.declarations.teamLeaderConfirmation}
                      onChange={(e) =>
                        change({
                          ...draft,
                          declarations: {
                            ...draft.declarations,
                            teamLeaderConfirmation: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>
                      As Team Leader, I confirm that the contact information supplied is accurate and
                      will serve as the primary channel for allotment notifications.
                    </span>
                  </label>
                  {errors["declarations.teamLeaderConfirmation"] && (
                    <p className="application-field-error">
                      {errors["declarations.teamLeaderConfirmation"]}
                    </p>
                  )}
                </div>

                <div className="application-nav-actions">
                  <button
                    type="button"
                    className="summit-button"
                    onClick={() => goTo(1)}
                  >
                    ← Back to Delegates
                  </button>
                  <button
                    type="submit"
                    className="summit-button summit-button-gold submit-final-btn"
                    disabled={submitting}
                  >
                    {submitting ? "Transmitting Application..." : "Submit Official Application"}
                  </button>
                </div>
              </div>
            )}
          </fieldset>
        </form>
      </section>

      {/* Right Column: Live YDS Delegate Pass (Desktop) */}
      <aside className="desktop-pass-column">
        <LiveDelegatePass />
      </aside>
    </div>
  );
}
