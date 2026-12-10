# Shell Eats

UMD dining hall menus, live from [nutrition.umd.edu](https://nutrition.umd.edu), as a web app and an Android APK. Not affiliated with the University of Maryland.

## Run it

```
npm install
npm run dev              # http://localhost:5173
npm run dev -- --host    # also reachable from a phone on the same Wi-Fi
```

APK (uses the portable toolchain in `%USERPROFILE%\android-tools`, same as Alek Weather):

```
powershell -ExecutionPolicy Bypass -File android\build-apk.ps1            # writes ShellEats-debug.apk
powershell -ExecutionPolicy Bypass -File android\build-apk.ps1 -Install   # and installs it over adb
```

## Publishing

- **Website:** every push to `main` on GitHub makes Netlify lint, test, build and deploy https://shell-eats.netlify.app (settings in `netlify.toml`).
- **Android app:** `powershell -ExecutionPolicy Bypass -File release.ps1 -Version 0.3 -Notes "What changed"` builds the APK and attaches it to a GitHub release. The Android-only download button in Settings always fetches the latest release. Bump `versionCode` and `versionName` in `android/app/build.gradle` first, and build on the same PC so updates install over the old app.

Other scripts: `npm test`, `npm run lint`, `npm run check:umd` (parses today's real menus for all halls and prints counts; run it if menus look empty).

## How the data works

nutrition.umd.edu has no API. Each page `/?locationNum={hall}&dtdate={M/D/YYYY}` is server-rendered HTML holding every meal for that hall and day. Halls: South Campus `16`, Yahentamitsi `19`, 251 North `51`.

The site sends no CORS headers, so the page never fetches it directly. It asks its own origin for `/umd/...`, and something forwards that:

| Where | Who forwards `/umd/...` |
| --- | --- |
| `npm run dev` / `npm run preview` | Vite proxy (`vite.config.js`) |
| APK | `MainActivity.fetchUmd` via `shouldInterceptRequest` |
| Hosted web (later) | a backend such as a Supabase Edge Function |

- `src/data/parseMenu.js` turns a page into `{ meals: [{ name, stations: [{ name, items: [{ name, recNum, tags }] }] }] }`. It uses only standard DOM calls, so a server function can reuse it.
- `src/data/menuSource.js` is the one place that knows where menus come from. It caches parsed menus in localStorage for 30 minutes and falls back to the last copy when offline. Swap its `fetchMenu` for a backend call when hosting.
- `recNum` is the `RecNumAndPort` id for `label.aspx`, which has full nutrition facts and ingredients; items currently link out to it.

## Shared cache (Supabase)

Without it, every user's device asks UMD for menus and labels. With it, a Supabase Edge Function (`supabase/functions/api`) keeps one copy in Postgres and contacts UMD only when that copy is stale: menus every 30 minutes for today and 3 hours for later days, labels every 2 weeks, one request at a time. Menus come back with every item's nutrition numbers, so the list shows grades without fetching labels. A scheduled job (`pg_cron`) runs every 15 minutes: each run refreshes up to 3 stale menus in the week and fills in up to 20 missing labels, small enough for the free plan's per-call compute limit.

Setup:
1. Create a Supabase project, then run `supabase/migrations/*_cache.sql` in its SQL editor.
2. Put the project URL in `.env` as `VITE_SUPABASE_URL` (it's public).
3. `npx supabase login`, then `npm run supabase:deploy`. It copies the shared parsers into `supabase/functions/_shared`, deploys the function, and prints the SQL that schedules the refresh. Run that in the SQL editor.

If the cache is down or `VITE_SUPABASE_URL` is empty, the app falls back to fetching UMD through `/umd/`, loading labels only for items that stay on screen, one at a time.

## Later

PWA, reviews (Supabase auth), in-app nutrition facts, diet plans, release signing and Play Store.
