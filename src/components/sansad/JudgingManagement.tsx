import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ImageInput } from "@/components/ImageInput";
import { uploadImage } from "@/functions/public";
import { getJudges, setJudge, setWinnerPortrait } from "@/functions/sansad";
type Token = () => Promise<string>;
export function JudgeAccess({ token, members, evaluations }: {
  token: Token;
  members: Record<string,unknown>[];
  evaluations: Record<string,unknown>[];
}) {
  const [email, setEmail] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const judges = useQuery({
    queryKey: ["appointed-judges"],
    queryFn: async () => getJudges({ data: { idToken: await token() } }),
  });
  async function change(address: string, enabled: boolean) {
    setBusy(true);
    try {
      await setJudge({ data: { idToken: await token(), email: address, enabled } });
      await judges.refetch();
      setMessage(enabled ? "Judge appointed." : "Judge access revoked.");
      setEmail("");
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="p-4 border rounded-xl space-y-3">
      <h3>Judging personnel</h3>
      <p>Appoint a judge by Google email. Each judge signs in to score MPs in both Houses.</p>
      <Link to="/judges" className="underline">
        Open judge sign-in
      </Link>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void change(email, true);
        }}
      >
        <label>
          Judge email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border p-2 w-full"
          />
        </label>
        <button disabled={busy} className="summit-button">
          Appoint judge
        </button>
      </form>
      {judges.isError && <p role="alert">{judges.error.message}</p>}
      <h4 className="font-semibold">Panel progress · {judges.data?.length ?? 0} appointed</h4>
      <ul className="divide-y">
        {judges.data?.map((j) => (
          <li key={j} className="py-2">
            <strong>{j}</strong>
            {["LOK_SABHA","RAJYA_SABHA"].map(house => {
              const roster = members.filter(mp => mp['house'] === house);
              const scored = new Set(evaluations.filter(score => score['judgeEmail'] === j).map(score => score['participantId']));
              return <p key={house}>{house === "LOK_SABHA" ? "Lok Sabha" : "Rajya Sabha"} · {roster.filter(mp => scored.has(mp['participantId'])).length} / {roster.length} scored</p>;
            })}{" "}
            <button className="underline" disabled={busy} onClick={() => void change(j, false)}>
              Revoke access
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{message}</p>
    </section>
  );
}
export function WinnerPhoto({
  category,
  nominee,
  token,
  refresh,
}: {
  category: string;
  nominee: { participantId: string; fullName: string; photoId?: string };
  token: Token;
  refresh: () => Promise<unknown>;
}) {
  const [file, choose] = useState<{ base64: string; filename: string; contentType: string } | null>(
      null,
    ),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function save() {
    if (!file) return;
    setBusy(true);
    try {
      const idToken = await token();
      const { id } = await uploadImage({ data: { ...file, idToken, kind: "portrait" } });
      await setWinnerPortrait({
        data: { idToken, category, participantId: nominee.participantId, photoId: id },
      });
      await refresh();
      choose(null);
      setMessage("Winner portrait saved.");
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy} className="my-3">
      <legend>
        {nominee.fullName} · {nominee.participantId}
      </legend>
      <ImageInput
        portrait
        camera
        label="Winner portrait"
        currentImageUrl={nominee.photoId ? "/api/images/" + nominee.photoId : null}
        onImageSelect={(base64, filename, contentType) =>
          choose(base64 ? { base64, filename, contentType } : null)
        }
      />
      <button
        type="button"
        className="underline"
        disabled={!file || busy}
        onClick={() => void save()}
      >
        Save winner portrait
      </button>
      <p role="status">{message}</p>
    </fieldset>
  );
}
