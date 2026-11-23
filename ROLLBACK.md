# YDS local review and rollback

The original project remains at `C:\Users\sabih\Downloads\parliament-passage-main\parliament-passage-main`. Its Git status was clean at the start and was checked again after the redesign. That directory is the exact pre-redesign restore point, including its original `.env`, Git history, remotes and configuration.

The review copy is `C:\Users\sabih\Downloads\parliament-passage-main\yds-redesign`. Its independent Git repository has no remote. The `yds-baseline` tag preserves the starting application source and assets. Environment files, Git metadata, dependency installations and generated output were excluded from the source snapshot. The installed dependencies were copied locally from the original installation.

| Restore point | Area | Source and asset ownership |
| --- | --- | --- |
| `yds-baseline` | Starting application | Original source and assets in the review repository |
| `yds-preview-isolation` | Credential-free preview | `src/integrations/firebase/client.ts`, `src/routes/auth.tsx`, `src/routes/_authenticated/` |
| `yds-homepage` | Entrance integration, homepage and shared layout | `src/routes/index.tsx`, `src/config/event.ts`, `src/components/review/HomeRoute.tsx`, `HomePayoff.tsx`, `ReviewShell.tsx`, `event-data.ts`, `home.css`, `review.css` |
| `yds-inner-pages` | Dossiers, directory, structure, results, organisers, developers, gallery and sponsors | Corresponding files in `src/routes/`, `src/config/party-snapshot.ts`, `src/config/published-community.ts`, `src/routeTree.gen.ts`, related directory and page CSS in `src/components/review/`, and `public/published-material/`. Also returns supported developer credit fields from `src/services/public.ts`. |
| `yds-party-cards` | Desktop chamber and emblem selection | `src/components/review/PartyChamber.tsx`, `party-chamber.css`, the chamber integration in `src/routes/parties.index.tsx` |
| `yds-homepage-motion` | New seat, emblem, bill and gallery motions | `src/components/review/motion.css` and its import in `ReviewShell.tsx` |
| `yds-registration` | Team application wizard, deadline gates and save paths | `src/routes/register.tsx`, `src/components/review/TeamApplication.tsx` and `register.css`, `src/config/registration.ts`, registration handlers in `src/functions/` and `src/services/`, and replacement of the old `RegistrationForm.tsx` |
| `yds-layout-review` | Responsive layout refinements and homepage source cleanup | `src/components/review/home.css` and `parties.css`, plus `src/routes/index.tsx` |

Run Git commands from the **review copy**. Use `git show --name-status <tag>` for the complete file list of a restore point. Keep later working edits in a local commit before applying a revert. If Git reports a conflict, inspect the overlapping lines, keep the parts of your later work you want, and continue the revert.

- **Party cards only** — `git revert yds-party-cards`. The searchable directory, profiles and their URLs remain available.
- **New motion only** — `git revert yds-homepage-motion`. The original Parliament entrance retains its artwork, timing and scroll sequence.
- **Registration only** — `git revert yds-registration`.
- **All application changes** — use the untouched original directory or run `git revert --no-commit yds-layout-review yds-registration yds-homepage-motion yds-party-cards yds-inner-pages yds-homepage yds-preview-isolation` in the review copy, inspect the staged diff, then commit the reversal locally. `ROLLBACK.md` is a handoff document and is deliberately outside the application changes.

Start the preview with `npm run dev -- --host 127.0.0.1 --port 4181 --strictPort`. The test form lives at `/register?test=true` in development. It stores fictional applications under `.yds-preview.local/applications/`, an ignored directory separate from production. The production flow needs the project's usual backend configuration and an approved, open registration window with a current deadline.

The party snapshot and emblems were verified against the 25 linked public dossiers. Gallery items are the original Parliament artwork. Summit event photos, developer portraits and individual developer contributions were unavailable in the supplied project and the public YDS pages.
