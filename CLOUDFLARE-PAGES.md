# Memora on Cloudflare Pages

This branch is prepared for Cloudflare Pages. The public website is served from `docs/`; Pages Functions in `functions/` provide the shared workshop API, and D1 stores only published sets and structures. Account registration, login, profile and progress remain on Supabase.

## Cloudflare project settings

- Production branch: `cloudflare-pages`
- Build command: leave empty
- Build output directory: `docs`
- Add a D1 database binding named `DB` to the Pages project (production and preview as desired).
- Apply `migrations/0001_workshop.sql` to that D1 database before opening the workshop API to visitors.

Cloudflare dashboard path for the database binding: Workers & Pages → Memora Pages project → Settings → Bindings → Add → D1 database. The Function code reads the binding as `env.DB`.

The Functions validate account tokens by calling the existing Supabase account API. They never store passwords, account sessions, profiles or learning progress in D1. Only published workshop sets and class/subject structures are stored there.

## Local data

The local server remains available for offline/local development. The public Pages deployment does not read files from the developer's PC. The current local workshop JSON files are empty, so there is no user content to migrate before creating the D1 database.

## Endpoint behavior

- `GET /api/public-sets` and `GET /api/public-structures` list published content.
- `POST` to those collection routes publishes or updates content for an authenticated account; structure publishing requires a teacher account.
- `DELETE /api/public-sets/:id` and `DELETE /api/public-structures/:id` remove only the caller's own publication.
- `GET /api/health` returns the Pages Function health response.

