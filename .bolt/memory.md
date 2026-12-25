# Project memory

## Product intent & audience

- Community lost & found board for SVECW college: post lost items, claim items (including return requests), and chat about them.
- Audience restricted to the college community — sign-up/login only accepts `@svecw.edu.in` addresses, with a friendly error for other domains and a format hint on the sign-up box.

## Brand personality & voice

- Friendly, practical community-tool tone; transparent when explaining technical tradeoffs and blockers.

## Visual design & UX direction

- Compass, search, inbox-style Lucide icons; utility/portal layout with discoverability features (search, inbox/notifications).
- Design and page flow intentionally unchanged through the backend migration; brief loading state while the auth session restores, plus surfaced auth errors on login/register.
- Pattern preference: status/progress surfaces directly on relevant pages (e.g., "My requests" section on Claim Requests page with item, status, message; "View progress" opens the item tracker; approved requests get an "Open chat" button).

## Decisions, constraints & rationale

- Stack: React + TypeScript, Vite, Tailwind CSS, Lucide React (global styling/icon/import rules per `.bolt/prompt`).
- Data layer fully migrated from localStorage to Supabase: store rewritten to async Supabase queries with the same public API; all call sites updated to async with fire-and-forget + toast on error; App.tsx waits for session load to avoid login-page flash on refresh.
- Real Supabase Auth replaces demo accounts; sessions persist across refreshes. Demo credentials removed entirely; auth secrets live only in app code/secure storage, never in memory files.
- supabase-js v2 typing mismatch worked around with an untyped client.
- RLS design (wired in code, pending migration apply): signed-in users can view items; only posters edit/delete their items; claims and chat visible only to claimant and poster.
- Return = case closed: marking an item returned deletes it and its chat history.
- User decided to start fresh on the shared board — no localStorage import.

## Open questions & assumptions

- DB project (campus-lost-find) still reports as paused; migration in `supabase/` (tables for items, claims, chat + RLS) not yet applied. Once truly Active, one-step apply should suffice since app code is fully wired.
- Schema file contents not yet verified against the live database after apply.
- Auto-deletion on return is destructive (chat history lost); confirm vs. archiving closed cases once server-side.
- Hard-blocking non-college emails: acceptable long-term, or need an admin/bypass path?