# Youth Democratic Summit (YDS) — Local Review & Rollback Guide

## 1. Safety & Rollback Guarantee
- **Untouched Original Folder**: `C:\Users\sabih\Downloads\parliament-passage-main\parliament-passage-main` remains 100% untouched and clean.
- **Exact Starting Backup**: `C:\Users\sabih\Downloads\parliament-passage-main\yds-original-backup` is an exact replica of the pre-redesign baseline.
- **Active Review Working Copy**: `C:\Users\sabih\Downloads\parliament-passage-main\yds-redesign` (Branch: `feature/redesign-v2`).
- **No Git Remotes**: Local repository has zero remote remotes configured; nothing will ever be pushed or deployed.

---

## 2. Restore Points & Tags

| Tag / Restore Point | Scope | Description & Changed Files |
| :--- | :--- | :--- |
| `yds-baseline` | Entire Project | Exact starting application before any redesign changes were introduced. |
| `yds-footer-cursor` | Footer & Cursor | Datanyx-inspired ash-like particle lettering wordmark `YDS ’26`, cursor-driven zoom-out/repulsion, and dual-element custom magnetic desktop cursor. (`CustomCursor.tsx`, `cursor.css`, `DatanyxParticleFooter.tsx`, `datanyx-footer.css`, `ReviewShell.tsx`) |
| `yds-party-placards` | Party Directory | Parliamentary desk placards with 3D Y-axis flip on desktop hover / touchscreen tap, generous party emblems, and brief CTA. (`PartyDirectory.tsx`, `parties.css`) |
| `yds-registration-v2` | Accreditation / Register | 3-step delegation enrolment wizard, live desktop YDS delegate pass with animated seat lights, mobile expandable banner, and local test preview. (`TeamApplication.tsx`, `register.css`, `routes/register.tsx`) |
| `yds-community-passes` | Developers & Organisers | Hanging conference accreditation passes with realistic lanyards and chrome clips (`developers.tsx`), and editorial portrait cards for summit leadership (`organisers.tsx`, `organizers.tsx`, `community.css`). |
| `yds-homepage-v2` | Homepage | "Take your seat in Parliament" chamber payoff, interactive two-house bill journey with seat lighting, preview of 3 accredited parties, and Poppins typography scale. (`HomePayoff.tsx`, `HomeRoute.tsx`, `home.css`, `__root.tsx`). |

---

## 3. Instant Rollback Commands

Run these commands from `C:\Users\sabih\Downloads\parliament-passage-main\yds-redesign`:

### A. Full Rollback (Bring back the old design)
If you say *"I don't like it"*, *"revert it"*, or *"bring back the old design"*:
```bash
git checkout yds-baseline -- src/
npm run build
```
This instantaneously restores every single file in `src/` to the exact pre-redesign state.

### B. Selective Section Rollback
- **Revert only the Footer & Custom Cursor**:
  ```bash
  git checkout yds-baseline -- src/components/review/DatanyxParticleFooter.tsx src/components/review/datanyx-footer.css src/components/review/CustomCursor.tsx src/components/review/cursor.css src/components/review/ReviewShell.tsx
  ```
- **Revert only the Party Placards (Return to flat list)**:
  ```bash
  git checkout yds-baseline -- src/components/review/PartyDirectory.tsx src/components/review/parties.css
  ```
- **Revert only the Registration Page & Pass**:
  ```bash
  git checkout yds-baseline -- src/components/review/TeamApplication.tsx src/components/review/register.css src/routes/register.tsx
  ```
- **Revert only the Developers / Organisers Badges**:
  ```bash
  git checkout yds-baseline -- src/routes/developers.tsx src/routes/organisers.tsx src/routes/organizers.tsx src/components/review/community.css
  ```
- **Revert only the Homepage**:
  ```bash
  git checkout yds-baseline -- src/components/review/HomePayoff.tsx src/components/review/HomeRoute.tsx src/components/review/home.css
  ```

---

## 4. Local Preview Server
Start or verify the development server:
```bash
npm run dev -- --host 127.0.0.1 --port 4182 --strictPort
```
- **Homepage Preview**: [http://127.0.0.1:4182/](http://127.0.0.1:4182/)
- **Registration Page (Official Status)**: [http://127.0.0.1:4182/register](http://127.0.0.1:4182/register)
- **Registration Page (Open Test Form Preview)**: [http://127.0.0.1:4182/register?test=true](http://127.0.0.1:4182/register?test=true)
- **Parties Directory**: [http://127.0.0.1:4182/parties](http://127.0.0.1:4182/parties)
- **Developers Passes**: [http://127.0.0.1:4182/developers](http://127.0.0.1:4182/developers)
- **Organising Committee**: [http://127.0.0.1:4182/organisers](http://127.0.0.1:4182/organisers)
