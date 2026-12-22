import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { signInWithPopup, signOut, type User } from "firebase/auth";
import { firebaseAuth, googleProvider } from "@/integrations/firebase/client";
import { judgeRoster, adminUpsertEvaluation } from "@/functions/sansad";
import "@/components/review/judging.css";
import { ReviewShell } from "@/components/review/ReviewShell";

export const Route = createFileRoute("/judges")({ ssr: false, component: JudgeDesk });
const criteria = {
  oratory: "Oratory",
  research: "Research",
  diplomacy: "Diplomacy",
  parliamentaryConduct: "Parliamentary conduct",
} as const;
function JudgeDesk() {
  const [user, setUser] = useState<User | null>(null),
    [error, setError] = useState("");
  useEffect(() => firebaseAuth?.onAuthStateChanged(setUser), []);
  return (
    <ReviewShell name="judges-page">
      <main className="summit-width summit-content space-y-5">
        <h1>Judges’ desk</h1>
        {user ? (
          <>
            <p>
              {user.email} ·{" "}
              <button onClick={() => firebaseAuth && void signOut(firebaseAuth)}>Sign out</button>
            </p>
            <Roster key={user.uid} user={user} />
          </>
        ) : (
          <>
            <p>Use the Google account appointed by the super admin.</p>
            <button
              className="summit-button"
              onClick={async () => {
                try {
                  if (!firebaseAuth) throw Error("Authentication is unavailable.");
                  await signInWithPopup(firebaseAuth, googleProvider);
                } catch (e) {
                  setError(String(e));
                }
              }}
            >
              Judge sign-in
            </button>
            <p role="alert">{error}</p>
          </>
        )}
      </main>
    </ReviewShell>
  );
}
type Member = Awaited<ReturnType<typeof judgeRoster>>[number];
function Roster({ user }: { user: User }) {
  const [house, setHouse] = useState("LOK_SABHA"),
    [id, setId] = useState(""),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("all");
  const [drafts] = useState(() => new Map<string, Record<string,string>>());
  const q = useQuery({
    queryKey: ["judge-roster", user.uid],
    queryFn: async () => judgeRoster({ data: { idToken: await user.getIdToken() } }),
    retry: false,
  });
  if (q.isError) return <p role="alert">{q.error.message}</p>;
  if (!q.data) return <p>Loading your judging roster…</p>;
  const members = q.data.filter(p => p.house === house);
  const scored = members.filter(p => p.scores).length;
  const visible = members.filter(p =>
    (status === "all" || Boolean(p.scores) === (status === "scored")) &&
    (p.name + " " + p.id).toLowerCase().includes(search.trim().toLowerCase()));
  const member = visible.find(p => p.id === id) ?? visible[0];
  return (
    <section className="judging-workspace">
      <aside className="judging-roster">
        <label>House<select value={house} onChange={e => {setHouse(e.target.value);setSearch("");}}>
          <option value="LOK_SABHA">Lok Sabha</option><option value="RAJYA_SABHA">Rajya Sabha</option>
        </select></label>
        <p><strong>{scored} of {members.length}</strong> MPs scored by you</p>
        <progress aria-label="House scoring progress" value={scored} max={members.length || 1}/>
        <label>Find an MP<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Name or participant ID"/></label>
        <label>Show<select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="all">All members</option><option value="pending">Awaiting your score</option><option value="scored">Already scored</option>
        </select></label>
        <ul>{visible.map(p => <li key={p.id}><button type="button" aria-pressed={member?.id === p.id} onClick={() => setId(p.id)}>
          <strong>{p.name}</strong><small>{p.id} · {drafts.has(p.id) ? "Unsaved draft" : p.scores ? "Scored" : "Awaiting score"}</small>
        </button></li>)}</ul>
      </aside>
      {member ? <Score key={member.id} member={member} drafts={drafts} user={user} refresh={() => q.refetch()} />
        : <p role="status">{members.length ? "No MPs match these filters." : "No MPs have been synced for this House."}</p>}
    </section>
  );
}

function Score({
  member,
  drafts,
  user,
  refresh,
}: {
  member: Member;
  drafts: Map<string, Record<string,string>>;
  user: User;
  refresh: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <form
      className="judging-card space-y-4"
      onChange={e => {
        const draft: Record<string,string> = {};
        new FormData(e.currentTarget).forEach((value,key) => { draft[key] = String(value); });
        drafts.set(member.id, draft);
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setMessage("");
        try {
          await adminUpsertEvaluation({
            data: {
              idToken: await user.getIdToken(),
              participantId: member.id,
              oratory: Number(f.get("oratory")),
              research: Number(f.get("research")),
              diplomacy: Number(f.get("diplomacy")),
              parliamentaryConduct: Number(f.get("parliamentaryConduct")),
              remarks: String(f.get("remarks") ?? ""),
            },
          });
          drafts.delete(member.id);
          await refresh();
          setMessage("Score saved for " + member.name);
        } catch (err) {
          setMessage(String(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <small>{member.id}</small>
      <h2>{member.name}</h2>
      <fieldset disabled={busy} className="grid grid-cols-2 gap-4">
        <legend>Score each criterion from 0 to 25</legend>
        {Object.entries(criteria).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              className="block w-full border p-2"
              type="number"
              required
              min="0"
              max="25"
              step="1"
              name={key}
              defaultValue={drafts.get(member.id)?.[key] ?? member.scores?.[key] ?? ""}
            />
          </label>
        ))}
      </fieldset>
      <label className="block">
        Private remarks
        <textarea
          disabled={busy}
          name="remarks"
          maxLength={500}
          defaultValue={drafts.get(member.id)?.['remarks'] ?? member.remarks}
          className="block w-full border p-2"
        />
      </label>
      <button className="summit-button" disabled={busy}>
        Save private score
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
