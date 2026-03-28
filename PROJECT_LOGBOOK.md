# Project Logbook

## Project
Babaji's Kriya Yoga - The App

## Purpose
Working handoff between sessions. Keep this file current with:
- what was changed
- what was verified
- known issues
- next actions

## Session Snapshot
Date: 2026-03-28

### Main outcomes
- Diagnosed Supabase signup failure as an API key issue, not a trigger issue.
- Verified the Supabase project ref `rmwrutbjrvftgyrosaqa` is correct.
- Confirmed the anon key previously hardcoded in the frontend was rejected by Supabase with `401 Invalid API key`.
- Removed the hardcoded Supabase fallback from the frontend and required real env vars instead.
- Made signup flow safer when email confirmation is enabled.
- Updated Python import scripts to load variables from `.env`.
- Fixed `.env` structure and added both frontend and server-side Supabase variables.
- Added provided `SUPABASE_SERVICE_ROLE_KEY` to `.env`.
- Verified the machine host can reach Supabase; DNS failures seen in agent-run Python imports were sandbox-related, not host-related.
- Imported data into Supabase and verified counts directly against the database.
- Added `source_url` to the import payload for `community_events`.
- Added a second Calendar view in the frontend using `react-big-calendar`, alongside the existing list view.
- Installed `react-big-calendar`, `date-fns`, and `@types/react-big-calendar`.
- Created a Supabase cron schedule for `scrape-sangha-events`, changed to Thursday at 03:00.

## Code changes

### Frontend auth / Supabase config
- Updated [src/lib/supabase.ts](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/src/lib/supabase.ts)
  - Removed hardcoded fallback URL/key.
  - Now requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Updated [src/components/AuthScreen.tsx](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/src/components/AuthScreen.tsx)
  - Removed immediate client-side `profiles` upsert during signup.
  - Added message flow for "account created, confirm email, then log in".

### Python import scripts
- Updated [scripts/import_all.py](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/scripts/import_all.py)
- Updated [scripts/import_siddha.py](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/scripts/import_siddha.py)
- Updated [scripts/import_journal.py](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/scripts/import_journal.py)
- Updated [scripts/import_events.py](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/scripts/import_events.py)
  - Added `dotenv` loading.
  - Changed `.env` loading to explicit project-root path.
  - Added `source_url` to event import payload.

### Event scraping/import pipeline
- Checked [scripts/scrape_events.py](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/scripts/scrape_events.py)
  - `source_url` was already being written, but currently as `EVENTS_URL` for all records.
  - It does not yet extract a per-event original URL.

### Calendar UI
- Updated [src/components/CalendarScreen.tsx](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/src/components/CalendarScreen.tsx)
  - Added view switch: `Lista` / `📅 Calendario`
  - Integrated `react-big-calendar`
  - Added monthly calendar view
  - Added event selection panel below the calendar
- Updated [src/index.css](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/src/index.css)
  - Added theme overrides for `react-big-calendar`

## Environment state

### `.env`
Current file: [/.env](/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App/.env)

Expected keys:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ORGANIZER_ID`

### Important note
- Frontend uses `VITE_*`
- Python scripts use `SUPABASE_*`

## Database / Supabase notes

### Confirmed diagnostics
- `/auth/v1/settings` on project `rmwrutbjrvftgyrosaqa` returned `Invalid API key` for the old anon key.
- This was the main reason signup was failing before reaching triggers.

### SQL changes applied by user
- `community_events.organizer_id` made nullable.
- Unique index created for `library_documents(title)`.

### Verified database counts after import
Checked directly against Supabase REST API:
- `siddha_masters`: `18`
- `library_documents` with `category='journal'`: `419`
- `community_events`: `76`

### Important unresolved discrepancy
- `community_events.source_url` verification returned `0` non-null rows when checked directly in Supabase.
- This means the current DB state does not yet confirm successful population of `source_url` in `community_events`.

## Scheduling / automation

### Cron
User created the cron job.

Requested schedule:
- Thursday at 03:00

Cron expression:
- `0 3 * * 4`

Target function:
- `https://rmwrutbjrvftgyrosaqa.supabase.co/functions/v1/scrape-sangha-events`

### Edge function status
- `supabase/functions/` does not yet contain an implementation in this repo.
- Only migration files were found under `supabase/`.
- The edge function `scrape-sangha-events` still needs to be created if automation is meant to work from the repo itself.

## Verification performed
- Verified host connectivity to Supabase outside sandbox:
  - DNS resolution works
  - `ping` works
  - HTTPS requests work
- Built frontend successfully after auth/config changes.
- Installed calendar dependencies.
- Calendar implementation was added; build verification was in progress during this session and should be rerun before shipping.

## Commands used often

### Import all data
```bash
cd "/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App" && python3 scripts/import_all.py
```

### Re-scrape events
```bash
cd "/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App" && python3 scripts/scrape_events.py
```

### Re-import events
```bash
cd "/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App" && python3 scripts/import_events.py
```

### Frontend build
```bash
cd "/Users/ZakiYogi/Desktop/World Successful Projects/Babaji's Kriya Yoga - The App" && npm run build
```

## Open issues
- Verify final frontend build after the `react-big-calendar` integration.
- Confirm whether the new calendar view works correctly in browser on desktop and mobile.
- Investigate why `community_events.source_url` still appears null in Supabase despite scraper/import updates.
- If the goal is per-event links, `scripts/scrape_events.py` must extract individual event URLs instead of reusing `EVENTS_URL`.
- Implement `supabase/functions/scrape-sangha-events/index.ts` if scheduled automation should live in Supabase.

## Recommended next steps
1. Run `npm run build` and fix any remaining frontend issues.
2. Start `npm run dev` and manually verify the `Lista / Calendario` switch in the Calendar tab.
3. Re-check `community_events.source_url` directly in Supabase after a controlled `scrape_events.py` + `import_events.py` run.
4. If needed, change the scraper to capture individual event links.
5. Add the edge function implementation under `supabase/functions/scrape-sangha-events/`.

