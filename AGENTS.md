<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Every calculation lives in `src/lib/calc/<module>.ts` as a pure function plus a `CalcDef` returning a `Report` (summary, checks, steps, hypotheses, limits, references); pages render it through `CalcPage`/`ReportView`. Why: one report shape feeds the screen, saved projects and the PDF.
- Reference tables (ampacities, ratings, factors) stay in `src/lib/calc/tables.ts` with their source cited. Why: results must be traceable, never invented.
- New calculation rule = new case in `src/test/calc.test.ts`.
- PRO access is decided by `public.is_pro()` in database policies; `isProActive` in `src/lib/plan.ts` only mirrors it for the UI. Why: the client must not be able to grant itself PRO.
- No payment code or simulated payment until Wave / Orange Money is integrated.
- Projects/account pages live under `src/routes/_authenticated/`; calculators stay public.
- Fundamental normative references live in `public.standards_library`, are read one page or item at a time through anonymous server functions, and are editable only through trusted Cloud operations; this keeps the growing catalog out of bundles and prevents visitor edits.
- Generator proposals use a pure calculation module behind a server function verifying the caller and `is_pro()`, with structured validated inputs; this prevents UI-only PRO gating and keeps missing technical data explicit.
- Quiz questions live in Cloud with read-only public access; private quiz attempts are owner-scoped and scored by an insert trigger from ten distinct question IDs and choices, never a client score. Why: the growing bank stays outside bundles and personal results remain isolated and authoritative.

- Course texts live in public.course_library with read-only published access, loaded one page or lesson at a time; existing lesson slugs stay stable. PRO previews stay in the public table and complete texts in course_content_pro with active-PRO RLS, read through an authenticated server function. Why: the growing teaching catalog stays out of bundles without breaking saved links.
- Material references live in public.material_library with read-only published access and paginated database search; distinguish general families from exact manufacturer references. Why: growing content stays outside bundles and generic characteristics never silently become product specifications.

- Optional Report.drawings stores self-contained SVG snapshots captured from the current editor on save/update; PDF validates and tiles these snapshots, and legacy reports without snapshots stay readable. Why: saved reports reproduce the view without changing historical inputs or fetching external media.
- Architectural geometry lives in src/lib/architecture as a validated versioned document in metres; 2D and future 3D derive from this single document, with project-owned Cloud plans and optimistic revisions. Why: avoid divergent representations and silent concurrent overwrites without changing legacy reports.
- The architectural 3D viewer uses three.js and React Three Fiber with the 3d-game skill, loaded lazily behind ClientOnly; read that skill before rendering or performance changes. Why: keep WebGL off SSR and diagnose scene-specific rendering failures rather than changing unrelated tools.
