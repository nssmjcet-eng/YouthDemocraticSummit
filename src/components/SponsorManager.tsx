import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { ImageInput } from "./ImageInput";
import { adminDeleteSponsor, adminMoveSponsor, adminUpsertSponsor } from "@/functions/admin";
import { uploadImage } from "@/functions/public";
import {
  groupSponsors,
  sponsorCategories,
  sponsorFields,
  type ManagedSponsor,
} from "@/config/sponsors";
import "./sponsor-manager.css";

type Props = { records: ManagedSponsor[]; getToken: () => Promise<string | null> };
type Upload = { base64: string; filename: string; contentType: string };
type Action =
  | { kind: "save"; record: ManagedSponsor; upload?: Upload | undefined }
  | { kind: "delete"; id: string }
  | { kind: "move"; id: string; direction: "up" | "down" };

const blank: ManagedSponsor = {
  id: "",
  name: "",
  category: "Platinum Sponsor",
  websiteUrl: "",
  description: "",
  isActive: true,
  displayOrder: 99,
  logoId: null,
};

export function SponsorManager({ records, getToken }: Props) {
  const queryClient = useQueryClient();
  const [draft, edit] = useState<ManagedSponsor | null>(null);
  const [upload, setUpload] = useState<Upload>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const open = !!draft;
  useEffect(() => {
    if (!open) return;
    const current = dialog.current;
    current?.showModal();
    return () => current?.close();
  }, [open]);

  const mutation = useMutation({
    mutationFn: async (action: Action) => {
      const idToken = await getToken();
      if (!idToken) throw new Error("Sign in again to manage sponsors.");
      if (action.kind === "delete") return adminDeleteSponsor({ data: { idToken, id: action.id } });
      if (action.kind === "move")
        return adminMoveSponsor({ data: { idToken, id: action.id, direction: action.direction } });
      const { id, websiteUrl, ...values } = action.record;
      const data = { idToken, ...values, websiteUrl: websiteUrl ?? "", ...(id ? { id } : {}) };
      const parsed = sponsorFields.safeParse(data);
      if (!parsed.success)
        throw new Error(parsed.error.issues[0]?.message || "Check the sponsor details.");
      const key = (s: string) => s.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
      if (records.some((item) => item.id !== id && key(item.name) === key(values.name)))
        throw new Error("A sponsor with this name already exists.");
      if (action.upload) {
        const logo = await uploadImage({ data: { idToken, ...action.upload, kind: "logo" } });
        data.logoId = logo.id;
      }
      return adminUpsertSponsor({ data });
    },
    onSuccess: async (_, action) => {
      await Promise.all(
        ["admin-sponsors", "public-data", "admin-stats"].map((k) =>
          queryClient.invalidateQueries({ queryKey: [k] }),
        ),
      );
      try {
        localStorage.setItem("yds-sponsors-updated", String(Date.now()));
      } catch {
        /* Other tabs refresh on focus. */
      }
      edit(null);
      setNotice(
        action.kind === "move"
          ? "Sponsor order saved."
          : action.kind === "delete"
            ? "Sponsor removed."
            : "Sponsor saved.",
      );
    },
  });
  const start = (record: ManagedSponsor) => {
    mutation.reset();
    setNotice("");
    setBusy(false);
    setUpload(undefined);
    edit(record);
  };
  const pending = mutation.isPending;
  const error = mutation.error && (
    <p role="alert" className="text-destructive">
      {mutation.error.message}
    </p>
  );
  return (
    <section className="sponsor-management">
      <header>
        <div>
          <span className="eyebrow">Sponsors &amp; partners</span>
          <h2 className="font-serif text-2xl">Sponsor management</h2>
        </div>
        <Button disabled={pending} onClick={() => start(blank)}>
          <Plus size={16} />
          Add sponsor
        </Button>
      </header>
      <p role="status">{notice}</p>
      {!draft && error}
      {!records.length && <p>No sponsors added yet.</p>}
      {groupSponsors(records).map(({ tier, members }) => (
        <section key={tier} className="managed-tier">
          <h3>
            {tier} <span>({members.length})</span>
          </h3>
          {members.map((s, index) => (
            <article key={s.id} aria-label={s.name}>
              {s.logoId && <img src={"/api/images/" + s.logoId} alt="" />}
              <div className="managed-name">
                <strong>{s.name}</strong>
                <span>
                  {s.category} · {s.isActive ? "Visible" : "Hidden"}
                </span>
              </div>
              <div className="managed-actions">
                {(["up", "down"] as const).map((direction) => (
                  <Button
                    key={direction}
                    variant="outline"
                    aria-label={"Move " + s.name + " " + direction}
                    disabled={
                      pending || (direction === "up" ? index === 0 : index === members.length - 1)
                    }
                    onClick={() => mutation.mutate({ kind: "move", id: s.id, direction })}
                  >
                    {direction === "up" ? <ArrowUp /> : <ArrowDown />}
                  </Button>
                ))}
                <Button variant="outline" disabled={pending} onClick={() => start(s)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  className="text-destructive"
                  disabled={pending}
                  onClick={() => {
                    if (
                      confirm('Delete sponsor "' + s.name + '"? This removes it from both pages.')
                    )
                      mutation.mutate({ kind: "delete", id: s.id });
                  }}
                >
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </section>
      ))}
      {draft && (
        <dialog
          ref={dialog}
          className="sponsor-editor"
          aria-labelledby="sponsor-editor-heading"
          onCancel={(e) => {
            e.preventDefault();
            if (!pending) edit(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!pending && !busy) mutation.mutate({ kind: "save", record: draft, upload });
            }}
          >
            <h3 id="sponsor-editor-heading">{draft.id ? "Edit sponsor" : "Add sponsor"}</h3>
            <label>
              Sponsor name
              <input
                required
                maxLength={140}
                value={draft.name}
                onChange={(e) => edit({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Category
              <select
                value={draft.category}
                onChange={(e) => edit({ ...draft, category: e.target.value })}
              >
                {Array.from(new Set([...sponsorCategories, ...records.map((r) => r.category)])).map(
                  (category) => (
                    <option key={category}>{category}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Official website
              <input
                type="url"
                placeholder="https://example.org"
                maxLength={2048}
                value={draft.websiteUrl ?? ""}
                onChange={(e) => edit({ ...draft, websiteUrl: e.target.value })}
              />
            </label>
            <ImageInput
              label="Sponsor logo"
              currentImageUrl={draft.logoId ? "/api/images/" + draft.logoId : null}
              onBusyChange={setBusy}
              onImageSelect={(base64, filename, contentType) => {
                setUpload(base64 ? { base64, filename, contentType } : undefined);
                if (!base64) edit((prev) => (prev ? { ...prev, logoId: null } : null));
              }}
            />
            <label>
              Description
              <textarea
                maxLength={2000}
                rows={2}
                value={draft.description}
                onChange={(e) => edit({ ...draft, description: e.target.value })}
              />
            </label>
            <label>
              Display order within tier
              <input
                type="number"
                required
                min={0}
                max={999999}
                value={draft.displayOrder}
                onChange={(e) => edit({ ...draft, displayOrder: Number(e.target.value) })}
              />
            </label>
            <label className="managed-active">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(e) => edit({ ...draft, isActive: e.target.checked })}
              />
              Show on both pages
            </label>
            {error}
            <div className="managed-actions">
              <Button type="button" variant="outline" disabled={pending} onClick={() => edit(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || pending || !draft.name.trim()}>
                {pending ? "Saving…" : draft.id ? "Save changes" : "Add sponsor"}
              </Button>
            </div>
          </form>
        </dialog>
      )}
    </section>
  );
}
