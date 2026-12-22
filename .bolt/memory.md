# Project memory

## Product intent & audience

- App is a community lost & found board: users post lost items, claim items, and chat about them.
- Current data is per-device/per-browser; a shared, multi-user board via Supabase is the identified future direction.

## Brand personality & voice

- Friendly, practical community-tool tone; helpful and transparent when explaining technical tradeoffs.

## Visual design & UX direction

- Interface uses compass, search, inbox-style Lucide icons; implies a utility/portal layout with discoverability features (search, inbox/notifications).

## Decisions, constraints & rationale

- Stack: React + TypeScript, Vite, Tailwind CSS, Lucide React (see `.bolt/prompt` for global styling/icon and import rules).
- Persistence implemented via browser localStorage so items, claims, and chats survive reloads.
- Supabase is connected and a database schema file exists, but tables were never created; app intentionally runs on browser storage for now.
- Known limitation: localStorage data is per-device/per-browser — wiring Supabase properly is the path to shared data across users.

## Open questions & assumptions

- Does the user want a shared cross-device board (i.e., migrate localStorage data model to Supabase tables now)?
- Schema file contents not yet applied; whether it matches current localStorage data model is unverified.
- No auth is in place yet; if Supabase is wired up, authentication requirements will need defining (store any credentials in secure config, never in code or memory).