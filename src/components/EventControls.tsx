import { CalendarClock, CheckCircle2, Flag } from "lucide-react";
import { isRegistrationOpen, registrationDeadline, type EventRecord } from "@/config/event";

type Action = "open" | "close" | "complete" | "reopen";

function localTime(value: string) {
  return (
    new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
}

export function EventControls({
  record,
  pending,
  onChange,
}: {
  record: EventRecord;
  pending: boolean;
  onChange: (action: Action) => Promise<void>;
}) {
  const completed = record.eventStatus === "COMPLETED";
  const locked = completed || ["CANCELLED", "POSTPONED"].includes(record.eventStatus);
  const deadline = registrationDeadline(record);
  const opens = record.officialInfo?.opensAt;
  const future = opens && Date.parse(opens) > Date.now();
  const expired = Date.parse(deadline) < Date.now();
  const enabled =
    record.freshRegistrationStatus === "OPEN" &&
    !locked &&
    record.eventStatus !== "REGISTRATION_CLOSED";
  const status = isRegistrationOpen(record)
    ? "Registration is open"
    : enabled && future && !expired
      ? "Registration is scheduled"
      : "Registration is closed";
  const toggle = () => {
    const message = enabled
      ? "Stop accepting applications now?"
      : future
        ? "Schedule registration to open on " + localTime(opens!) + "?"
        : "Open registration now?";
    if (window.confirm(message)) void onChange(enabled ? "close" : "open");
  };
  const complete = () => {
    if (
      window.confirm(
        "Mark the summit as completed? This closes registration and replaces the current public announcement with a thank-you notice. Results and voting controls are unchanged.",
      )
    )
      void onChange("complete");
  };
  const reopen = () => {
    if (
      window.confirm(
        "Revert the summit from Completed back to Scheduled? Registration will remain closed until you choose to open it.",
      )
    )
      void onChange("reopen");
  };
  return (
    <section
      aria-label="Live event controls"
      className="overflow-hidden rounded-xl border border-gold/50"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card p-5">
        <div className="min-w-0 space-y-2">
          <h3 className="flex items-center gap-2 font-bold">
            <CalendarClock size={18} />
            {status}
          </h3>
          {!locked && (
            <p className="text-sm text-muted-foreground">
              {expired
                ? "The deadline has passed. Review the dates above before reopening."
                : future
                  ? "Opening date: " + localTime(opens!)
                  : "Deadline: " + localTime(deadline)}
            </p>
          )}
          {!locked && !enabled && !expired && (
            <p className="text-sm">
              To schedule a later opening, save the opening date above, then enable registration
              here.
            </p>
          )}
        </div>
        {!locked && (
          <button
            className="min-h-11 rounded-md border border-current px-4 text-sm font-semibold disabled:opacity-50"
            type="button"
            disabled={pending || (!enabled && expired)}
            onClick={toggle}
          >
            {enabled
              ? "Close registration"
              : future
                ? "Schedule registration"
                : "Open registration"}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gold/50 bg-[#15392e] p-5 text-[#fff7e8]">
        <div className="max-w-xl space-y-1">
          <h3 className="flex items-center gap-2 font-semibold">
            {completed ? <CheckCircle2 size={20} /> : <Flag size={18} />}
            {completed ? "Summit completed" : "Closing ceremony"}
          </h3>
          <p className="text-sm leading-relaxed text-[#eee1c7]">
            {completed
              ? "The public thank-you notice is live. Results stay under your control."
              : "Close registration and display “The summit has concluded.” across the public site. Results remain unchanged."}
          </p>
        </div>
        {completed ? (
          <button
            type="button"
            disabled={pending}
            onClick={reopen}
            className="min-h-11 rounded-full border border-[#f2d3a1]/70 bg-transparent px-5 py-2 text-sm font-bold text-[#f2d3a1] hover:bg-[#f2d3a1]/15 disabled:opacity-50"
          >
            Revert to scheduled
          </button>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={complete}
            className="min-h-11 rounded-full bg-[#f2d3a1] px-5 py-2 text-sm font-bold text-[#15392e] hover:bg-[#fff1d8] disabled:opacity-50"
          >
            Mark event complete
          </button>
        )}
      </div>
    </section>
  );
}
