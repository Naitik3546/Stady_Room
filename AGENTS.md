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
- Painting list (21 works) and quotes live in src/data/paintings.ts; images use CDN asset pointers for compressed 1920px-wide copies of the Wikimedia originals to avoid oversized downloads and redirects.
- Random/time/localStorage values are set in useEffect, never at render, to avoid SSR hydration mismatches.
- Painting cache selection and idle background preloading live in src/lib/painting-loading.ts; consume only a recognized cached URL and persist the next URL after download and decode so refresh never waits on network selection.
- The prism glass uses backdrop-filter: url(#prism-glass) only in Chromium; other browsers get the frosted blur fallback class.
- Painting search matching lives in src/lib/painting-search.ts as a pure, tested function; the search bar UI is src/components/PaintingSearch.tsx and only reports the chosen painting upward.
- Story information and CDN cover pointers live in src/data/novels.ts; /novels/ and /novels/$slug consume that shared catalog so artwork and navigation stay consistent.
- The / route renders src/components/StudyRoom.tsx, which owns the single painting state shared by the fluted-glass landing and the glass dashboard; only button clicks switch states so the painting never re-picks.
