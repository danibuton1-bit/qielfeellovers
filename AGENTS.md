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

## Imported static site
- Keep the Qielfeel catalog in TanStack; preserve legacy static HTML in public and display template URLs in an isolated iframe to avoid source-script collisions with React.
- Keep imported media on Lovable CDN with asset pointers; rewrite repository-owned media references to those URLs, while retaining compatible third-party links.
- Never copy source Git metadata or overwrite the project's managed router, dependency versions, or server entry when updating the import.
- Catalog template families from template-catalog.json; use real local play pages and explicitly mark redirect-only families unavailable rather than substituting unrelated content.
- Preserve original source attribution comments for provenance while removing visible owner navigation and watermarks; never retain external dashboard redirects.
- Keep catalog search and category in validated URL search parameters so shared links preserve the selected view.

- Load each legacy template runtime once, after its dependencies; preserve inline initialization rather than importing another template runtime, because their global declarations collide.

## Personal messages
- Keep personal message and reply rows behind server functions with no browser table access; public message IDs are unguessable sharing capabilities, not history credentials.
- Bind history to a server-issued HttpOnly device cookie, store only its SHA-256 hash on message rows, and filter every history read by that hash to avoid exposing replies.
- Use private message-photo storage and scoped server uploads with validated size/type; return expiring photo URLs only for the selected shared message.
- Personalize legacy templates through explicit message selectors and an opaque-origin iframe, leaving source runtimes and attribution intact to avoid collisions and visitor HTML execution.

## Admin dashboard
- Admin auth uses ADMIN_EMAIL/ADMIN_PIN secrets plus a hashed HttpOnly session row in admin_sessions; admin tables have RLS with no policies and are only touched by server functions after requireAdmin.
- Admin template files live in the private admin-files bucket and are served via /api/public/f/* with a CSP sandbox header so uploaded HTML runs in an opaque origin.

## Template configuration and AI
- Keep Groq calls in groq.server.ts with server-only secrets, bounded timeouts and model fallback so chat and admin generation share recovery.
- Template settings use stable detected keys and data-qiel-* attributes; persist values in personal_messages.template_options and apply the same mapping in preview and shared messages.
- Store uploaded setting media privately with device-hash ownership checks and sign URLs only when reading a selected message; message-videos intentionally has no browser policies.
