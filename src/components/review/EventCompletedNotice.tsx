import { Link } from "@tanstack/react-router";
import { useEvent, usePublication } from "./event-data";
import "./event-completed.css";

export function EventCompletedNotice() {
  const event = useEvent();
  const publication = usePublication();
  if (event.record.eventStatus !== "COMPLETED") return null;
  return (
    <section className="event-completed-notice" aria-label="Summit completion">
      <div className="summit-width event-completed-inner">
        <div>
          <p className="event-completed-label">Youth Democratic Summit</p>
          <h2>The summit has concluded.</h2>
          <p>Thank you to our delegates, organisers and partners for being part of the House.</p>
        </div>
        {publication.data?.resultsReleased && (
          <Link to="/results">View published results ↗</Link>
        )}
      </div>
    </section>
  );
}

