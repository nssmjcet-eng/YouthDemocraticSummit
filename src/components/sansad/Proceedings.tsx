import { useState } from "react";
import { Megaphone } from "lucide-react";
import { partyImage } from "@/components/review/party-data";
import { SpeakerTimer } from "./SpeakerTimer";
import { useBroadcast, FeedState, PageHeading } from "./DigitalParliament";
function Portrait({ name, photoId }: { name: string; photoId?: string | null }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("");
  return (
    <div className="house-portrait">
      <span aria-hidden="true">{initials}</span>
      {photoId && (
        <img
          key={photoId}
          src={"/api/images/" + photoId}
          alt={name}
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      )}
    </div>
  );
}

export function Proceedings() {
  const [expanded, setExpanded] = useState(false);
  const query = useBroadcast();
  const data = query.data?.published ? query.data : undefined;
  const session = data?.session;
  const speaker = session?.currentSpeaker;
  const announcements = data?.announcements || [];
  const activities = data?.activities || [];
  return (
    <>
      <PageHeading
        title="Live proceedings"
        subtitle="The recognised speaker, the Chair and the latest business before the House."
      />
      <FeedState query={query}>
        {data?.published && (
          <>
            <div className="broadcast-spread">
              <section className="broadcast-floor" aria-label="House floor">
                <div className="broadcast-dateline">
                  <span>{(data as any).activeHouse?.replace(/_/g, " ")}</span>
                  <span>{session?.status?.replace(/_/g, " ")}</span>
                </div>
                <div className="broadcast-lead" key={speaker?.participantId || "empty"}>
                  <figure className="broadcast-photo">
                    <Portrait name={speaker?.fullName || "YDS"} photoId={speaker?.photoId} />
                    {speaker?.partyLogoId && (
                      <img
                        className="broadcast-party-mark"
                        src={partyImage({ logoId: speaker.partyLogoId }) ?? undefined}
                        alt={speaker.partyName}
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                    )}
                  </figure>
                  <div className="broadcast-byline">
                    <p className="folio-label">
                      {speaker
                        ? speaker.status === "ENDED"
                          ? "Last recognised MP"
                          : speaker.status === "PAUSED"
                            ? "Speech paused"
                            : "Recognised speaker"
                        : "House floor"}
                    </p>
                    <h2>{speaker?.fullName || "Awaiting recognition"}</h2>
                    {speaker && (
                      <>
                        <p>
                          {speaker.partyName} · Seat {speaker.seatNumber}
                        </p>
                        <p>
                          {[speaker.bloc, speaker.portfolio, speaker.state]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <SpeakerTimer speaker={speaker} serverTime={data.serverTime} />
                      </>
                    )}
                  </div>
                </div>
                <div className="broadcast-topic">
                  <span>Order of business</span>
                  <strong>{session?.currentTopic || session?.sessionTitle}</strong>
                </div>
              </section>
              <aside className="broadcast-chair">
                <p className="folio-label">Presiding over the House</p>
                <Portrait
                  name={session?.presidingOfficerName || "Chair"}
                  photoId={session?.presidingOfficerPhotoId}
                />
                <h2>{session?.presidingOfficerName}</h2>
                <p>{session?.presidingOfficerTitle}</p>
                {announcements.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs uppercase tracking-widest text-[#73552d] font-bold flex items-center gap-1.5">
                      <Megaphone size={13} /> Official Announcements
                    </p>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {announcements.map((a) => (
                        <div
                          key={a.id}
                          className="p-3 rounded-lg bg-[#f3efe4] border border-[#ab663b]/30 text-xs"
                        >
                          <p className="font-semibold text-[#1c2e22]">{a.title}</p>
                          <p className="text-[#425644] mt-1 leading-relaxed">{a.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </aside>
            </div>

            <section id="activity" className="sitting-journal" aria-labelledby="journal-heading">
              <header>
                <h2 id="journal-heading">The sitting journal</h2>
                <span>Latest first · IST</span>
              </header>
              {activities.length === 0 ? (
                <p>The first entry will appear when the House records an activity.</p>
              ) : (
                <ol>
                  {(expanded ? activities : activities.slice(0, 5)).map((act) => (
                    <li key={act.id}>
                      <time dateTime={act.createdAt}>
                        {new Date(act.createdAt).toLocaleTimeString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        <small>
                          {new Date(act.createdAt).toLocaleDateString("en-IN", {
                            timeZone: "Asia/Kolkata",
                            day: "numeric",
                            month: "short",
                          })}
                        </small>
                      </time>
                      <div>
                        <small>{act.house?.replaceAll("_", " ")}</small>
                        <h3>{act.title}</h3>
                        {act.summary && <p>{act.summary}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              {activities.length > 5 && (
                <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                  {expanded ? "Show latest five" : "Show earlier entries"}
                </button>
              )}
            </section>
          </>
        )}
      </FeedState>
    </>
  );
}
