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

## Project rules (QIRA'A)

- Membership status is derived, never stored: `src/lib/membership.ts` and the SQL function `membership_status()` compute it from `profiles.trial_ends_at` / `pro_ends_at`. Why: one source of truth for trial/Pro, enforced in RLS too.
- Membership dates change only through security-definer RPCs (`activate_pro`, `simulate_membership`); `profiles` grants UPDATE on `name` only. Why: users must not grant themselves Pro.
- Writes to progress tables are gated in RLS by `has_access()`; video media and video progress by `is_pro()`. Why: the paywall in the layout is UI only.
- Signed-in pages live under `src/routes/_authenticated/` (client-only, `ssr: false`); the paywall is applied once in `_authenticated/route.tsx`. Why: the session lives in the browser.
- Shared query definitions live in `src/lib/queries.ts`, never exported from route files. Why: route files are code-split and must export only `Route`.
- The tahsin curriculum is static JSON in `src/data/tahsin-lessons.json`, generated from the "My Tahsin" module PDF; anatomy images are CDN assets in `src/assets/makhraj/`. Why: fixed content, no admin editing in the MVP.
- Qur'an text, translation and word-by-word come from api.quran.com, tafsir from equran.id, audio from everyayah.com, all fetched in the browser. Why: no Qur'an data is stored in the app.
- AI recitation check = server function `src/lib/recitation.functions.ts` (gateway transcription) + pure scoring in `src/lib/recitation.ts`. Why: scoring is testable and the key stays on the server.
- Colors come from tokens in `src/styles.css` (5 makhraj colors + soft tints, target red, badge gold); no hard-coded color utilities in components.
