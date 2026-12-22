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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Screens read and change data only through `useBank()` (`src/components/bank/bank-provider.tsx`); a backend replaces the bodies of its actions, not the screens. Why: the owner wants the backend added without rebuilding the interface.
- Money rules (amount checks, balance changes, totals) live as pure functions in `src/lib/bank/logic.ts` with tests in `src/test/bank-logic.test.ts`. Why: the same rules must hold in the UI and in any backend.
- Signed-in pages live under `src/routes/_authenticated/`; `/` is the sign-in page. Why: one guard for every banking screen.
- Currency and locale come from `src/lib/bank/config.ts`; format with `src/lib/bank/format.ts`, never inline. Why: one place to change how money is shown.
