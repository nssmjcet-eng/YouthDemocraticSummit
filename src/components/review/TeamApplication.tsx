import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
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

const steps = ["Team & leader", "Members", "Team platform", "Review"] as const;
const schemas = [leaderDetails, memberDetails, platformDetails, declarations] as const;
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
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [draft, setDraft] = useState(blank);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState("");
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

  function goTo(index: number) {
    setStep(index);
    setErrors({});
    setServerError("");
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }

  function textField(
    name: string,
    label: string,
    value: string,
    update: (next: string) => void,
    type = "text",
  ) {
    return (
      <Field name={name} label={label} errors={errors}>
        <input
          id={name}
          type={type}
          value={value}
          onChange={(e) => update(e.target.value)}
          maxLength={240}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
        />
      </Field>
    );
  }

  function yesNo(
    name: string,
    question: string,
    value: boolean | null,
    update: (next: boolean) => void,
  ) {
    return (
      <fieldset
        className="application-choice"
        id={name}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      >
        <legend>{question}</legend>
        <div>
          {[true, false].map((option) => (
            <label key={String(option)}>
              <input
                name={name}
                type="radio"
                checked={value === option}
                onChange={() => update(option)}
              />{" "}
              {option ? "Yes" : "No"}
            </label>
          ))}
        </div>
        {errors[name] && (
          <p className="application-field-error" id={`${name}-error`}>
            {errors[name]}
          </p>
        )}
      </fieldset>
    );
  }

  function fillExample() {
    const suffix = crypto.randomUUID().slice(0, 8);
    change({
      ...blank,
      temporaryTeamName: `Sample Debate Team ${suffix}`,
      applicationEmail: `team-${suffix}@example.com`,
      teamLeader: {
        ...blank.teamLeader,
        fullName: "Sample Leader",
        email: `leader-${suffix}@example.com`,
        contactNumber: "2025550100",
        collegeName: "Example College",
      },
      members: blank.members.map((entry, i) => ({
        ...entry,
        fullName: `Sample Delegate ${i + 2}`,
        contactNumber: `202555010${i + 1}`,
      })),
      experience: { hasNssMjcetMun: false, strongestAreas: ["Parliamentary Debate", "Research"] },
      politicalAgenda:
        "Our team proposes paid apprenticeships, regional skills centres and better access to job guidance for students. We would ask the House to publish annual participation and employment outcomes, and to set clear goals for rural access.",
      recommendation: { hasRecommendation: false, recommenderName: "" },
    });
    goTo(0);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    const result = schemas[step]?.safeParse(draft);
    if (!result?.success) {
      const issues = result?.error.issues ?? [];
      setErrors(Object.fromEntries(issues.map((issue) => [issue.path.join("."), issue.message])));
      requestAnimationFrame(() => errorSummary.current?.focus());
      return;
    }
    if (step < steps.length - 1) {
      goTo(step + 1);
      return;
    }

    requestId.current ||= crypto.randomUUID();
    const payload = registrationSchema.safeParse({ ...draft, requestId: requestId.current });
    if (!payload.success) {
      setServerError("Review your team, member and platform details before submitting.");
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
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      setServerError(
        message.includes("DUPLICATE")
          ? "An application already exists for this team leader email."
          : message.includes("REGISTRATION_")
            ? "Registration is currently closed."
            : "The application could not be saved. Your entries are still here. Try submitting again.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (receipt)
    return (
      <section className="application-receipt" aria-live="polite">
        <Check size={40} aria-hidden="true" />
        <h2 ref={heading} tabIndex={-1}>
          {local ? "Test application saved" : "Application received"}
        </h2>
        <p>
          {draft.temporaryTeamName} · <strong>{receipt}</strong>
        </p>
        <p>
          {local
            ? "Your sample team was saved to this local preview."
            : "Keep your application reference for enquiries. Selection results will appear on the results page once published."}
        </p>
        <Link to="/results" className="summit-button">
          View results
        </Link>
      </section>
    );

  return (
    <section
      className="application-panel"
      aria-label={local ? "Local test application" : "Team application"}
    >
      <div className="application-top">
        <p className="summit-label">
          {local ? "Local test registration" : "Official team application"}
        </p>
        {local && (
          <button
            className="summit-text-link"
            type="button"
            onClick={fillExample}
            disabled={!hydrated || submitting}
          >
            Fill with sample team
          </button>
        )}
      </div>
      <ol className="application-steps">
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={step === index ? "step" : undefined}
            data-complete={step > index}
          >
            <span aria-hidden="true">{step > index ? "✓" : index + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <form onSubmit={submit} noValidate aria-busy={!hydrated || submitting}>
        <fieldset className="application-form-fields" disabled={!hydrated || submitting}>
          <h2 tabIndex={-1} ref={heading}>
            {steps[step]}
          </h2>
          {Object.keys(errors).length > 0 && (
            <p tabIndex={-1} ref={errorSummary} className="application-alert" role="alert">
              Check the highlighted fields before continuing.
            </p>
          )}
          {step === 0 && (
            <div className="application-grid">
              {textField("temporaryTeamName", "Temporary team name", draft.temporaryTeamName, (v) =>
                change({ ...draft, temporaryTeamName: v }),
              )}
              {textField(
                "applicationEmail",
                "Application email",
                draft.applicationEmail,
                (v) => change({ ...draft, applicationEmail: v }),
                "email",
              )}
              {textField("teamLeader.fullName", "Leader’s full name", leader.fullName, (v) =>
                setLeader("fullName", v),
              )}
              {textField(
                "teamLeader.email",
                "Leader’s email",
                leader.email,
                (v) => setLeader("email", v),
                "email",
              )}
              {textField(
                "teamLeader.contactNumber",
                "Leader’s phone",
                leader.contactNumber,
                (v) => setLeader("contactNumber", v),
                "tel",
              )}
              {textField("teamLeader.collegeName", "Leader’s college", leader.collegeName, (v) =>
                setLeader("collegeName", v),
              )}
              <Field name="teamLeader.yearOfStudy" label="Year of study" errors={errors}>
                <select
                  id="teamLeader.yearOfStudy"
                  value={leader.yearOfStudy}
                  onChange={(e) => {
                    const year = yearOptions.find((option) => option === e.target.value);
                    if (year) setLeader("yearOfStudy", year);
                  }}
                >
                  {yearOptions.map((year) => (
                    <option key={year}>{year}</option>
                  ))}
                </select>
              </Field>
              {leader.yearOfStudy === "Others" &&
                textField(
                  "teamLeader.yearOfStudyOther",
                  "Year or category",
                  leader.yearOfStudyOther ?? "",
                  (v) => setLeader("yearOfStudyOther", v),
                )}
              {textField(
                "teamLeader.courseBranch",
                "Course or branch (optional)",
                leader.courseBranch ?? "",
                (v) => setLeader("courseBranch", v),
              )}
            </div>
          )}
          {step === 1 && (
            <div className="application-members">
              {draft.members.map((member, index) => {
                const update = (key: keyof typeof member, value: string) =>
                  change({
                    ...draft,
                    members: draft.members.map((entry, i) =>
                      i === index ? { ...entry, [key]: value } : entry,
                    ),
                  });
                return (
                  <fieldset key={index}>
                    <legend>Delegate {index + 2}</legend>
                    <div className="application-grid">
                      {textField(
                        `members.${index}.fullName`,
                        `Delegate ${index + 2} full name`,
                        member.fullName,
                        (v) => update("fullName", v),
                      )}
                      {textField(
                        `members.${index}.contactNumber`,
                        `Delegate ${index + 2} phone`,
                        member.contactNumber,
                        (v) => update("contactNumber", v),
                        "tel",
                      )}
                      {textField(
                        `members.${index}.email`,
                        "Email (optional)",
                        member.email ?? "",
                        (v) => update("email", v),
                        "email",
                      )}
                      {textField(
                        `members.${index}.college`,
                        "College (optional if same)",
                        member.college ?? "",
                        (v) => update("college", v),
                      )}
                      {textField(
                        `members.${index}.yearOfStudy`,
                        "Year of study (optional)",
                        member.yearOfStudy ?? "",
                        (v) => update("yearOfStudy", v),
                      )}
                      {textField(
                        `members.${index}.courseBranch`,
                        "Course or branch (optional)",
                        member.courseBranch ?? "",
                        (v) => update("courseBranch", v),
                      )}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          )}
          {step === 2 && (
            <div className="application-platform">
              {yesNo(
                "experience.hasNssMjcetMun",
                "Has your team participated in an NSS MJCET MUN?",
                draft.experience.hasNssMjcetMun,
                (value) =>
                  change({ ...draft, experience: { ...draft.experience, hasNssMjcetMun: value } }),
              )}
              {draft.experience.hasNssMjcetMun &&
                textField(
                  "experience.munEventDetails",
                  "MUN details (optional)",
                  draft.experience.munEventDetails ?? "",
                  (v) =>
                    change({ ...draft, experience: { ...draft.experience, munEventDetails: v } }),
                )}
              <fieldset
                className="application-choice"
                aria-describedby={
                  errors["experience.strongestAreas"] ? "strengths-error" : undefined
                }
              >
                <legend>What are your team’s strongest areas?</legend>
                <div>
                  {strongestAreas.map((area) => (
                    <label key={area}>
                      <input
                        type="checkbox"
                        checked={draft.experience.strongestAreas.includes(area)}
                        onChange={(e) =>
                          change({
                            ...draft,
                            experience: {
                              ...draft.experience,
                              strongestAreas: e.target.checked
                                ? [...draft.experience.strongestAreas, area]
                                : draft.experience.strongestAreas.filter((old) => old !== area),
                            },
                          })
                        }
                      />{" "}
                      {area}
                    </label>
                  ))}
                </div>
                {errors["experience.strongestAreas"] && (
                  <p className="application-field-error" id="strengths-error">
                    {errors["experience.strongestAreas"]}
                  </p>
                )}
              </fieldset>
              <Field name="politicalAgenda" label="Team’s political agenda" errors={errors}>
                <p id="agenda-hint">At least 30 words. The summit recommends 200–300.</p>
                <textarea
                  id="politicalAgenda"
                  rows={7}
                  value={draft.politicalAgenda}
                  maxLength={12000}
                  aria-invalid={Boolean(errors["politicalAgenda"])}
                  aria-describedby={
                    errors["politicalAgenda"] ? "agenda-hint politicalAgenda-error" : "agenda-hint"
                  }
                  onChange={(e) => change({ ...draft, politicalAgenda: e.target.value })}
                />
              </Field>
              {yesNo(
                "recommendation.hasRecommendation",
                "Do you have a recommendation?",
                draft.recommendation.hasRecommendation,
                (value) =>
                  change({
                    ...draft,
                    recommendation: { ...draft.recommendation, hasRecommendation: value },
                  }),
              )}
              {draft.recommendation.hasRecommendation &&
                textField(
                  "recommendation.recommenderName",
                  "Recommender’s name",
                  draft.recommendation.recommenderName,
                  (v) =>
                    change({
                      ...draft,
                      recommendation: { ...draft.recommendation, recommenderName: v },
                    }),
                )}
            </div>
          )}
          {step === 3 && (
            <div className="application-review">
              <article>
                <div>
                  <h3>{draft.temporaryTeamName}</h3>
                  <p>Application email: {draft.applicationEmail}</p>
                  <p>
                    {leader.fullName} · {leader.collegeName} · {leader.email} ·{" "}
                    {leader.contactNumber}
                  </p>
                </div>
                <button type="button" onClick={() => goTo(0)} disabled={submitting}>
                  Edit leader
                </button>
              </article>
              <article>
                <div>
                  <h3>Remaining delegates</h3>
                  <ul>
                    {draft.members.map((m, i) => (
                      <li key={i}>
                        {m.fullName} · {m.contactNumber}
                      </li>
                    ))}
                  </ul>
                </div>
                <button type="button" onClick={() => goTo(1)} disabled={submitting}>
                  Edit delegates
                </button>
              </article>
              <article>
                <div>
                  <h3>Team platform</h3>
                  <p>{draft.experience.strongestAreas.join(" · ")}</p>
                  <p>{draft.politicalAgenda}</p>
                </div>
                <button type="button" onClick={() => goTo(2)} disabled={submitting}>
                  Edit platform
                </button>
              </article>
              <fieldset className="application-declarations" disabled={submitting}>
                <legend>Confirm your application</legend>
                {(
                  [
                    [
                      "teamDeclaration",
                      "I confirm that this team has exactly five members and that the information provided is accurate.",
                    ],
                    [
                      "teamLeaderConfirmation",
                      "I am authorised to submit this team application as team leader and will be the primary point of contact.",
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label>
                      <input
                        type="checkbox"
                        checked={draft.declarations[key]}
                        aria-describedby={
                          errors[`declarations.${key}`] ? `${key}-error` : undefined
                        }
                        onChange={(e) =>
                          change({
                            ...draft,
                            declarations: { ...draft.declarations, [key]: e.target.checked },
                          })
                        }
                      />
                      {label}
                    </label>
                    {errors[`declarations.${key}`] && (
                      <p className="application-field-error" id={`${key}-error`}>
                        {errors[`declarations.${key}`]}
                      </p>
                    )}
                  </div>
                ))}
              </fieldset>
            </div>
          )}
          {serverError && (
            <p className="application-alert" role="alert">
              {serverError}
            </p>
          )}
          <div className="application-actions">
            {step > 0 && (
              <button
                type="button"
                className="summit-button"
                onClick={() => goTo(step - 1)}
                disabled={submitting}
              >
                Back
              </button>
            )}
            <button
              type="submit"
              className="summit-button summit-button-gold"
              disabled={submitting}
            >
              {step < steps.length - 1
                ? "Continue"
                : submitting
                  ? "Saving…"
                  : local
                    ? "Save test application"
                    : "Submit application"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
