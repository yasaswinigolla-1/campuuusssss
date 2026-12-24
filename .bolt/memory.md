# Project memory

## Product intent & audience

- Community lost & found board for SVECW college: users post lost items, claim items (including return requests), and chat about them.
- Audience restricted to the college community — sign-up and login only accept `@svecw.edu.in` email addresses; other domains are rejected with an explanatory message.
- Current data is per-device/per-browser; shared multi-user board via Supabase remains the identified future direction.

## Brand personality & voice

- Friendly, practical community-tool tone; helpful and transparent when explaining technical tradeoffs.

## Visual design & UX direction

- Compass, search, inbox-style Lucide icons; utility/portal layout with discoverability features (search, inbox/notifications).
- Sign-up box includes a hint showing the required `@svecw.edu.in` email format.
- Pattern preference: status/progress info should surface directly on relevant pages rather than requiring users to hunt through item lists (e.g., "My requests" section on Claim Requests page).

## Decisions, constraints & rationale

- Stack: React + TypeScript, Vite, Tailwind CSS, Lucide React (see `.bolt/prompt` for global styling/icon and import rules).
- Persistence via browser localStorage so items, claims, and chats survive reloads.
- Supabase is connected and a schema file exists, but tables were never created; app intentionally runs on browser storage for now.
- Email domain restriction (`@svecw.edu.in`) is enforced in the store for both registration and login validation.
- A demo account exists using the restricted domain (credentials live in app code/storage; never record them in memory).
- Return = case closed: marking an item as returned automatically deletes the item and its chat history — no manual cleanup needed.
- Claim Requests page includes a "My requests" section: lists items the user has claimed/asked to return, with item, status, and message; "View progress" opens the item's progress tracker, and approved requests get an "Open chat" button for handover coordination.
- Legacy accounts saved in a browser with non-college emails can no longer log in, though they remain in storage.
- Known limitation: localStorage data is per-device/per-browser — wiring Supabase properly is the path to shared data.

## Open questions & assumptions

- Does the user want a shared cross-device board (migrate localStorage data model to Supabase tables now)?
- Schema file contents not yet applied; whether they match the current localStorage data model is unverified.
- Auth exists only as local/demo logic; if Supabase is wired up, real authentication will need defining (store credentials in secure config, never in code or memory).
- Is hard-blocking non-college emails acceptable long-term, or should there be an admin/bypass path?
- Auto-deletion on return is destructive (chat history lost); confirm this is desired vs. archiving closed cases.