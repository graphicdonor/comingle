# WePray

A Buddhist practice companion in Hindi and English: Pali prayers with their
meaning and AI narration, morning and evening practice, guided meditation,
Jātaka tales, the Dhammapada with its commentary stories, and beginner
guides. Free, no ads, no sign-up, works offline.

- **Website and web app:** https://www.wepray.in (the app itself is at `/app`)
- **Android app:** `in.wepray.app` on Google Play, built from `native/`
- **Content editor (CMS):** https://www.wepray.in/cms

This repository also holds the code for earlier community features (feed,
communities, directory, matrimonial). They are switched off, not deleted:
see `src/lib/features.ts`.

## Repository map

| Path | What it is |
|---|---|
| `src/app/(marketing)` | Landing page (`/`): a scroll-driven time-lapse film of one day under the Bodhi tree |
| `src/app/(main)` | The web app: Today (`/app`), Prayers (`/practice`), Meditate, Learn, Settings (`/preferences`), legal pages |
| `src/app/cms` | The CMS: content, review workflow, access, users, subscribers, audit log |
| `src/app/api` | Route handlers (content for the app, CMS, email sign-up, usage count, older community APIs) |
| `src/lib/practice`, `src/lib/learn` | Content and logic shared by the website and the Android app |
| `src/lib/cms` | CMS model, storage and workflow |
| `native/` | The Android app (Expo, React Native). It imports `src/lib` directly |
| `scripts/` | Content and asset pipelines (see below) |
| `public/` | Images, illustrations, splash art, narration and sound files |
| `supabase/` | Database schema and migrations (used by the community features and accounts) |

## Running it

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

`npm run dev` and `npm run build` first run `scripts/fetch-cms-content.ts`,
which downloads the content published in the CMS. Without CMS access the
app uses its built-in content.

Key environment variables (values live in `.env.local` and in Netlify, never
in git): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET` (CMS admin password, and signs
unsubscribe links), `ELEVENLABS_API_KEY` (narration), `OPENAI_API_KEY`
(draft generation),
`NEXT_PUBLIC_SITE_URL`.

The Android app:

```bash
cd native
npm install
npx expo start           # development
```

## Checks before a release

```bash
npx tsc --noEmit -p .                 # website types
(cd native && npx tsc --noEmit)       # app types
npx eslint <changed files>            # the old community files carry known lint errors
npm run build
```

## Deploying

- **Website:** push to `main`; Netlify builds and deploys automatically. An
  hourly Netlify function (`netlify/functions/cms-scheduler.mts`) publishes
  scheduled CMS items and tidies stored records.
- **Android:** raise `version` and `versionCode` in `native/app.json`, then:

  ```bash
  cd native
  npx expo prebuild --platform android --clean --no-install
  cd android && ./gradlew assembleRelease bundleRelease
  ```

  The upload key and its passwords are kept outside the repository, in
  `~/.gradle/gradle.properties` (`WEPRAY_UPLOAD_*`); the config plugin
  `native/plugins/with-release-signing.js` wires them into every regenerated
  Android project. Upload
  `app/build/outputs/bundle/release/app-release.aab` to Play Console.
  Content, narration and the story list reach the app from the live site
  without a new release; new images, sounds and screens need one.

## Content pipelines

All generated text is labelled as a draft in the app until a reviewer
approves it in the CMS.

| Script | What it does |
|---|---|
| `scripts/fetch-cms-content.ts` | Downloads published CMS content and maps narration clips (runs before every build) |
| `scripts/generate-prayer-audio.ts` | AI narration for every prayer line (ElevenLabs; Pali chanted, meanings read) |
| `scripts/generate-story-audio.ts` | AI narration for the Jātaka tales and Dhammapada stories (ElevenLabs, one narrator per story) |
| `scripts/generate-verse-audio.ts` | AI narration for the 423 Dhammapada verses (ElevenLabs) |
| `scripts/voice-auditions.ts` | Finds and compares ElevenLabs voices on a listening page |
| `scripts/build-dhammapada.ts` | Builds the Dhammapada text from SuttaCentral Pali and Max Müller's English |
| `scripts/generate-dhammapada-notes.ts` | Drafts Hindi translations, explanations and reflections for the Dhammapada |
| `scripts/make-meditation-sounds.ts` | Writes the meditation bell, chime and breath sounds for the Android app |
| `scripts/process-lotus-splash.mjs` | Prepares the lotus splash art (removes the magenta background) |
| `scripts/capture-landing-screens.mjs` | Retakes the app screenshots shown in the landing page phones |
| `scripts/make-icons.mjs` | Makes every app icon from `scripts/data/logo/wepray-icon-source.png` |
| `scripts/process-illustrations.mjs`, `scripts/process-splash.mjs` | Older image pipelines (posture illustrations, sunrise art) |

## More documentation

- `ARCHITECTURE.md`: how everything fits together, feature by feature, with
  known gaps.
- `MODERATION.md`: the AI moderation used by the community features.
- `AGENTS.md`, `native/AGENTS.md`: notes for coding assistants about this
  Next.js and Expo version.
