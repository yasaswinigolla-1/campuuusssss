# Project memory

## Product intent & audience

- Community lost & found board for SVECW college: users post lost items, claim items (including return requests), and chat about them.
- Audience restricted to the college community — sign-up and login only accept `@svecw.edu.in` email addresses; other domains are rejected with an explanatory message.

## Brand personality & voice

- Friendly, practical community-tool tone; helpful and transparent when explaining technical tradeoffs.

## Visual design & UX direction

- Compass, search, inbox-style Lucide icons; utility/portal layout with discoverability features (search, inbox/notifications).
- Sign-up box includes a hint showing the required `@svecw.edu.in` email format.
- Pattern preference: status/progress info should surface directly on relevant pages rather than requiring users to hunt through item lists (e.g., "My requests" section on Claim Requests page).

## Decisions, constraints & rationale

- Stack: React + TypeScript, Vite, Tailwind CSS, Lucide React (see `.bolt/prompt` for global styling/icon and import rules).
- Persistence is still browser localStorage; Supabase migration was requested but is blocked because the user's Supabase project is paused (free-tier projects pause after ~1 week of inactivity). User must restore it from the Supabase dashboard before backend work can proceed.
- Agreed migration plan (pending project restore): create tables for items, claims, and chat messages from the existing schema; add real email sign-in restricted to `@svecw.edu.in`; enable RLS — any signed-in user can view items, only the poster can edit/delete their item, only claimant and poster can read a claim and its chat. Keep the current design/UI intact.
- Supabase is connected in the app and a schema file exists, but tables were never created; localStorage remains the active data layer.
- Return = case closed: marking an item as returned deletes the item and its chat history.
- Claim Requests page includes a "My requests" section with item, status, and message; "View progress" opens the item's tracker; approved requests get an "Open chat" button.
- Demo credentials must stay in app code/secure storage, never in memory or this file.

## Open questions & assumptions

- Once the Supabase project is restored: migrate the localStorage data model to the tables (schema file contents not yet verified against it), and replace local/demo auth with Supabase email sign-in.
- Should existing per-device localStorage data be migrated to the shared board, or discarded on switchover?
- Is hard-blocking non-college emails acceptable long-term, or should there be an admin/bypass path?
- Auto-deletion on return is destructive (chat history lost); confirm this is desired vs. archiving closed cases once data is server-side.