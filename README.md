# Babaji's Kriya Yoga App

React + TypeScript + Vite app for Babaji's Kriya Yoga practice tracking, study, community, and role-based tools.

## Stack

- React 18 + TypeScript + Vite
- Tailwind CSS
- Supabase client
- Capacitor-ready configuration

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy the example environment file and adjust if needed:

```bash
cp .env.example .env
```

3. Run the app:

```bash
npm run dev
```

4. Build for production:

```bash
npm run build
```

## Supabase

Default client values point at:

- URL: `https://rmwrutbjrvftgyrosaqa.supabase.co`
- Anon key: embedded in `src/lib/supabase.ts` and overrideable with `VITE_SUPABASE_ANON_KEY`

Environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPABASE_AI_FUNCTION` default: `ai-assistant`

## Included Screens

1. Auth
2. Home / sadhana tracker
3. Mala counter
4. Calendar
5. Library
6. Blog community
7. Kriya techniques
8. Profile
9. Acharya panel
10. Teacher resources
11. AI assistant

## Notes

- Blog likes are stored locally because the provided schema does not include a persistent likes table.
- Teacher manuals and comment support are UI stubs ready to connect to storage or extra tables.
- The AI assistant calls a Supabase Edge Function and falls back gracefully if the function is not deployed.

## Capacitor

Capacitor config is included in `capacitor.config.ts`.

Useful commands:

```bash
npm run cap:sync
npm run cap:open:ios
npm run cap:open:android
```
