# Architecture

WePray is a Buddhist practice companion in Hindi and English, on the web
(www.wepray.in, a Next.js 16 app) and on Android (an Expo app in `native/`
that shares the website's content and logic). Readers pray along with Pali
prayers and their meaning, follow morning and evening practice, meditate,
and learn from guides, Jātaka tales and the Dhammapada. There is no sign-up:
everything works on the device and offline, with an optional Google sign-in
to sync across devices. Content is edited and reviewed in a CMS at `/cms`.

The project began as a community platform (communities, feed, profiles,
directory listings, matrimonial, donations) with pre-publish AI moderation.
That code, its data and its API routes are still here but **switched off**:
their pages redirect home (`src/lib/features.ts`, `src/proxy.ts`). This doc
covers both:

- **The practice companion** (the live product) right after the tech stack.
- **Conventions, data model and community features**, which still describe
  that switched-off code accurately and matter if any of it comes back.

`MODERATION.md` covers the community features' content moderation in full.
`README.md` is the quick start: running, checks, deploying, content scripts.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (`next@16.2.9`), App Router, React 19 |
| Backend | Supabase (Postgres + Auth), no separate API server |
| Media storage | Cloudinary — signed direct uploads (see Media storage below) |
| Auth | Optional Google sign-in (Supabase Auth) to sync practice data; phone OTP belongs to the switched-off community features |
| Android app | Expo SDK 58 / React Native 0.88 in `native/` (expo-router, expo-audio, Animated with the native driver), sharing `src/lib` through Metro |
| CMS storage | Supabase Storage, private bucket `cms` (JSON files: items, versions, audit, usage counts, subscribers, activity); public bucket `cms-audio` |
| AI narration | ElevenLabs (`eleven_multilingual_v2`, Indian Voice Library voices), clips made ahead of time and served as static files |
| Draft writing | OpenAI (`gpt-5.5`) via `scripts/generate-dhammapada-notes.ts`; output always labelled as a draft |
| Image and sound pipelines | `sharp` and macOS `afconvert`, run locally from `scripts/` |
| AI moderation | OpenAI Moderations API (`omni-moderation-latest`), `openai@^6` SDK |
| Styling | Tailwind CSS v4 (CSS-first/PostCSS setup) |
| Animation | Framer Motion (`^12`) |
| Icons | `lucide-react` |
| Testing | Playwright (`@playwright/test`) — no unit test runner configured |
| Deployment | Netlify (`@netlify/plugin-nextjs`); an hourly scheduled function (`netlify/functions/cms-scheduler.mts`) |
| Push notifications | Expo Push API, sent from a Supabase Edge Function (`supabase/functions/send-push`, Deno) |
| DB migrations | Supabase CLI (`npx supabase`), linked to the hosted project |

No state-management library, no data-fetching library (no React Query/SWR),
no ORM. Data fetching is Supabase's JS client called directly from Server
Components or Route Handlers; client state is local `useState`.

## The practice companion

### Pages and navigation

Five tabs on web and Android: **Today** (`/app`), **Prayers** (`/practice`),
**Meditate**, **Learn**, **Settings** (`/preferences` on the web). The
Android app uses the same paths for its screens (`native/src/app`), so
search results and links work in both.

- **Today:** greeting, the morning or evening practice card with an
  animated scene (`src/lib/practice/practice-scene.ts` holds the layout
  shared by the CSS version and the native Animated version), the verse of
  the day (it links to its full Dhammapada page), meditation and the story
  of the day.
- **Prayers:** ten Pali prayers with Hindi and English meaning, read aloud
  line by line (AI clips, or the device voice for lines without one),
  pronunciation practice (`pronunciation.ts`; recording yourself is web
  only) and morning and evening sessions (`sessions.ts`). Reminders are
  calendar events on the web and notifications in the app (`reminders.ts`).
- **Meditate:** seven practices (as published in the CMS), 3 to 20 minutes, with a visual breathing
  guide and "Sounds for closed eyes" (below).
- **Learn:** beginner guides (how to pray, how to sit), 20 Jātaka tales and
  the Dhammapada library.

### Content: built-in, CMS and the build

Every content type ships with a built-in set (`prayers-seed.ts`,
`meditations.ts`, `verses.ts`, `jataka-seed.ts`). Before every build,
`scripts/fetch-cms-content.ts` downloads what's published in the CMS into
`src/lib/cms/published-content.json` and maps narration clips by content
hash (`clip-manifest.json`, `story-clips.json`). Published prayers,
meditations and verses replace the built-in set once the CMS has any.
**Jātaka tales merge instead** (`mergeStories` in `jataka-seed.ts`): a
published story replaces the built-in one with the same slug, and the rest
stay, so publishing a few never hides the others.

The Android app bundles the same content and, on launch, downloads the
latest from `/api/content` (prayers, meditations, verses, stories, clip
maps), so content and narration update without a Play release. Images,
sounds and new screens need one.

### The CMS (`/cms`)

Content types: prayers, meditations, daily verses, Jātaka tales. Each item
keeps a working copy and a live copy; every save is a numbered version and
every action is in the audit log. Workflow: draft, submitted, in review,
changes requested, approved, scheduled, published, archived. Roles: Super
Admin, Content Admin, Editor, Language Reviewer (per language), Subject
Reviewer, Media Manager. People sign in with Google using an email listed
under **Access**; the admin password (`ADMIN_SECRET`) always has full
access. Publishing triggers a site rebuild.

Super Admin only, because they hold personal data:

- **Users** (`/cms/users`): every account in Supabase Auth (email, name,
  sign-in method, sign-up date, last sign-in, practice sync on, subscribed
  to emails), plus the **activity log** of account events: signed up,
  signed in (Google, recorded in `src/app/auth/callback/route.ts`),
  subscribed, unsubscribed, removed from the list, deleted account. Never
  what anyone reads or practises. Stored as `activity/{month}/…json` in the
  `cms` bucket (`src/lib/activity.ts`) and kept 12 months.
- **Subscribers** (`/cms/subscribers`): people who opted in to occasional
  emails (`src/lib/subscribers.ts`). One file per address, named by a hash
  of it, so signing up twice changes nothing. The CSV export includes each
  person's signed unsubscribe link (HMAC with `ADMIN_SECRET`), which
  `/unsubscribe` honours. The form has a honeypot and a limit of five
  attempts per hour per IP. Collection only: sending needs an email service.

The dashboard shows the anonymous daily device count (`usage.ts`: a random
device ID, language, installed or not, device kind; switchable off in
Settings). The hourly scheduler publishes scheduled items, rolls up the
counts and deletes old rate-limit and activity records.

### Narration (voices)

All narration is made ahead of time with ElevenLabs and served as static
40 kbps AAC clips, so no key reaches a reader. `src/lib/practice/tts-config.ts`
holds the voices and their settings:

- **Pali** (prayer lines and Dhammapada verses) is chanted by Taksh, slowly
  and evenly, from Devanagari (pronounced far better than romanised Pali).
- **Hindi and English meanings** of prayers and verses are read by Kanika.
- **Stories** take turns between Zara, Monika, Kanika and Taksh
  (`storyVoice`), with one narrator per story for both languages.

Each clip's file name is a hash of its voice, settings and text, so a change
to any of them remakes only the affected clips; the generators delete old
clips only after every new one is made. Scripts:
`generate-prayer-audio.ts`, `generate-story-audio.ts`,
`generate-verse-audio.ts` (all 423 verses; takes a range, stops cleanly when
the quota runs out) and `voice-auditions.ts` (search the Voice Library and
compare voices on a page). The build (`fetch-cms-content.ts`) maps text to
clips in `clip-manifest.json`, `story-clips.json` and `verse-clips.json`,
which `/api/content` also sends to the Android app. The CMS audio tool makes
clips for edited prayer lines with the same voices (it needs
`ELEVENLABS_API_KEY` on Netlify).

### Jātaka tales

Twenty short retellings in Hindi and English (`jataka-seed.ts`), each with
a painting (`public/illustrations/jataka/{slug}.webp`, bundled in the app
too via `native/src/components/story-art.ts`) and AI narration per part
(title, each paragraph, lesson) from `scripts/generate-story-audio.ts`. The
Listen player (`use-story-voice.ts` on web, `useStoryVoice` in
`native/src/lib/voice.ts`) follows the paragraph being read. A story with
no painting shows its Jātaka number in a seal.

### The Dhammapada library (`/learn/dhammapada`)

- **Text:** 26 chapters, 423 verses (`dhammapada-source.json`), built by
  `scripts/build-dhammapada.ts` from SuttaCentral's Mahāsaṅgīti Pali (CC0)
  and Max Müller's 1881 English (public domain, Project Gutenberg #2017).
  The script drops chapter colophons and the closing summary, and restores
  verse 127, which the Gutenberg transcription lost. Where Müller
  translated two verses together, both show the same English with a note.
- **Drafts:** Hindi translation, an explanation and a reflection question
  for every verse, plus chapter introductions
  (`dhammapada-notes.json`, from `scripts/generate-dhammapada-notes.ts`).
  The prompt forbids gendered Hindi first-person forms and caste readings
  of "brāhmaṇa". Everything is labelled as a draft awaiting Pali and Hindi
  review, and the meaning section as "editorial, not scripture".
- **Commentary stories:** ten stories from the Dhammapada Commentary
  (`dhammapada-stories.ts`), retold from Burlingame's *Buddhist Legends*
  (1921), linked to their verses through the commentary's story names
  (`vatthu`), narrated like the Jātaka tales, labelled "a traditional
  account, not scripture".
- **Reading:** bookmarks and history stay on the device
  (`dhammapada-reading.ts`, a local store that resolves to browser storage
  on the web and device storage in the app). No streaks or scores.
- **Keeping pages light:** the library (about 500 KB of text) loads only on
  its own pages. Pages that only link to it use `dhammapada-refs.ts`; the
  search index adds verses only when search opens
  (`dhammapada-search.ts`, registered at start-up in the app). Keep these
  boundaries when adding links from Today or Learn.
- **Not in the CMS yet:** the verses and stories are edited in code.

### Meditation sounds

`src/lib/practice/meditation-sounds.ts` synthesises every sound in code (no
recordings to license): the starting bell, a three-strike ending bell, a
lighter time chime, and a 10-second breath cycle that swells for 4 s and
fades for 6 s, silent at both ends. The website renders them in the
browser (`meditation-audio.ts`); `scripts/make-meditation-sounds.ts` writes
the same sounds as files for the app (`native/assets/sounds`,
`native/src/lib/bell.ts`). Each breath cycle is started from the session
clock at the right offset, so sound and breathing circle stay together
after a pause. Chimes (off, halfway, every 5 minutes, every minute) never
sound at the start or end, and one missed while the device slept is
skipped rather than played late. Choices are saved per device
(`meditationSounds` in `preferences.ts`).

### Search

`src/lib/practice/search.ts` searches on the device, ignoring case and
diacritics, in Hindi, and Pali typed in Devanagari. It covers prayers,
guides, meditations and Jātaka tales, plus Dhammapada verses (by number,
"dhammapada 183", or words) and commentary stories once
`registerDhammapadaSearch()` has run.

### Offline

The web app's service worker (`public/sw.js`; bump `CACHE_VERSION` when
cached assets such as icons change) keeps visited pages. "Download for
offline" in Settings saves every page and clip in `offlineUrls()`
(`offline.ts`): all prayers and sessions, guides, Jātaka tales, the
Dhammapada home, chapters and stories (verse pages are kept as they're
read), images, the splash art and all narration. The Android app bundles
its content and keeps clips once played, or all at once from Settings.

### Accounts, privacy and what's stored

- Without an account, everything (preferences, saved and recent prayers,
  reading history, bookmarks, meditation sound choices) stays on the
  device.
- With the optional Google sign-in (`sync.ts`), saved prayers, recent
  prayers, reading preferences and language sync through the user's own
  Supabase Auth metadata; nothing else.
- The server holds only: the anonymous daily device count, email
  subscribers who opted in, and the account-event log. The Privacy Policy
  (`src/lib/legal-docs.ts`) describes each; update it with any change here.

### Android app (`native/`)

Expo Router screens in `native/src/app`. Metro (`native/metro.config.js`)
resolves `@/lib/…` to the website's `src/lib`, swaps its browser storage
for device storage, and keeps one copy of React, so content, translations,
search and logic are shared. App-only pieces live in `native/src/lib` and
`native/src/components`.

- **Launch:** the system splash shows the lotus bud on dark water
  (`assets/images/splash-lotus.png`, background `#04101A`), then
  `LotusSplash` plays the same lotus portal as the website from the shared
  timeline in `src/lib/splash.ts`.
- **Icon:** adaptive icon from `scripts/make-icons.mjs` (the art at 77% on a
  blurred copy of itself, so the halo and lotus stay inside launcher masks);
  the themed (monochrome) icon is the meditator outline.
- **Releases:** see `README.md`. Signing comes from
  `native/plugins/with-release-signing.js` and `~/.gradle/gradle.properties`.
  `android-twa/` is the earlier Trusted Web Activity wrapper, no longer
  used.

### Landing page journey

`/` opens with a sticky full-screen film of a day under the Bodhi tree,
dawn to night over five chapters (`src/components/landing/journey`).
Scrolling drives one progress value; each chapter is a time of day. The cream
page slides up over the scene at the end. Optional sound (`sound.ts`): wind,
a bell per chapter, crickets from dusk. Counts in the copy (prayers, stories,
practice minutes) come from the content, so they stay true.

- **The film** (`public/landing/day/day-1080.mp4` on large screens,
  `day-720.mp4` on phones and small windows): one photoreal 8-second
  time-lapse from a fixed camera (made with Google Veo), scrubbed by the
  scroll. `CHAPTER_FRAMES` in `journey.tsx` is the frame each chapter rests
  on; between them the scroll picks the frame, eased so fast flicks glide.
  Encoded without audio, a keyframe every 6 frames and no B-frames, so seeks
  are quick (about 55 frames a second while scrolling). It is downloaded
  whole (~6 MB at 1080p, ~3.5 MB at 720p, both from Gemini's 1080p
  upscale) and played from memory; iOS needs one muted play before it
  will seek. A slow zoom-out across the day adds depth.
- **Loader ("one breath")**: while the first still loads, a golden point
  of light breathes in the dark with "Breathe in / साँस लें" and "Breathe
  out / साँस छोड़ें"; when ready, the light swells into the sun and a round
  window opens from it onto the valley (a mask hole grown through the
  `@property --hole`). It stays at least one breath (1.6 s from page
  start) on a first visit, opens at once on a return in the same session,
  and never waits more than 4 s. Reduced motion: a still glow and a fade.
- **Stills** (`public/landing/day/chapter-1…5.webp`, frames from the film)
  crossfade underneath. They show at once while the film downloads, and are
  all there is for reduced motion or data saver.
- **Remaking it:** the Gemini prompt is in `landing-video-prompts.txt` (kept
  outside the repo). The source carried a visible Gemini sparkle at the
  bottom right; it was covered with a soft-edged patch of the grass beside it
  (ffmpeg `crop=114:117:1566:840` overlaid at `1683:840` on the 1080p
  source), then encoded with `-tune film -g 6 -bf 0 -an -movflags
  +faststart` (CRF 29 at 1080p, 28 at 720p). Re-take the stills at the
  frames in `CHAPTER_FRAMES`.

**Below the film** the cream page slides up with: a showcase stage
(`showcase.tsx`: three phones under the dusk still; as it comes into view
the side ones turn toward the reader once and then hold still, since
animating 3D tilts on every scroll frame made the screenshots shimmer); the feature cards; the
prayer you can try; the prayer library; a meditation card with the running
timer; a night-sky Stories section (`story-gallery.tsx`: the Jātaka paintings
drifting in two rows, plus a Dhammapada verse); the guides; private &
offline; and the closing call to action over the sunrise still.

The phones are `device.tsx`: a realistic Android frame (metal edge, side
keys, punch-hole camera, status bar, gesture bar, glass reflection) drawn in
CSS around a real screenshot from `public/landing/screens/`. Retake those
after app changes with `scripts/capture-landing-screens.mjs` (instructions
at its top); the status bar colour per screen is in `device.tsx`.

## Conventions & patterns

These are the load-bearing decisions that repeat across every feature. Read
this section before adding a new mutation or table — it'll save you from
re-deriving something that was already deliberately decided.

### No Server Actions — Route Handlers only

`grep -rln '"use server"' src/` returns nothing. Every mutation that needs a
server-only secret (an admin key, the OpenAI key) goes through a `route.ts`
Route Handler instead. Simple, RLS-safe mutations that don't need a secret
(joining a community, liking a post, editing your own profile) skip the
server entirely and call Supabase directly from a `"use client"` component
via the browser client. There is no middle ground — no tRPC, no generic
"API layer." If you're adding a mutation, the decision is just: *does this
need a secret or elevated privilege the browser can't hold?* If yes, Route
Handler. If no, call Supabase directly from the component.

### Three Supabase clients, three trust levels

- **`src/lib/supabase/client.ts`** — browser client (anon key). The only
  one usable in `"use client"` components. Session lives in cookies via
  `@supabase/ssr`'s `createBrowserClient`.
- **`src/lib/supabase/server.ts`** — server/SSR client (anon key, but reads
  the caller's session from the request's cookies via `createServerClient`).
  Used in Server Components and Route Handlers that need to act *as the
  calling user* — RLS still applies, so this can't do anything the user
  themself couldn't.
- **`src/lib/supabase/admin.ts`** — service-role client. Bypasses RLS
  entirely. Used narrowly: admin pages, the moderation pipeline's DB writes,
  and the specific moment a Route Handler needs to flip a row from
  `pending_review` to `published`/`blocked` after the calling user's own
  RLS-scoped insert already happened. Never exposed to the browser.

Rule of thumb: reach for the admin client only when you need to act across
users' data with no owning session (admin panel) or to perform the one step
in a pipeline that a real user's own RLS grants could never allow. Default
to the server/browser client otherwise.

**`server.ts`'s `getUser()` is not the real Auth-server call.** It's
wrapped to delegate to `getSession()` (which just decodes the JWT already
sitting in the request's cookies) whenever it's called with no explicit
token argument. `proxy.ts` already makes the one real `getUser()`
network round-trip that validates the session against the Auth server for
every request that needs it — every Server Component and Route Handler
downstream of that middleware would otherwise redundantly re-validate the
same token over the network again, which was costing every server-rendered
page an extra ~300-400ms. Server Components and Route Handlers trust that
middleware already ran; the one place that still needs the real network
check is `proxy.ts` itself, which is why it wasn't touched by this change.
Don't "fix" this wrapper back to a real network call without checking
whether that reintroduces the exact page-load regression it was added to
remove.

### Route Handlers accept cookie *or* Bearer-token auth

The native mobile app has no cookies — it sends its Supabase access token
as `Authorization: Bearer <token>`. Every user-facing Route Handler
(`/api/moderation/*`, `/api/account/delete`, `/api/surveys/[id]`) calls
`getAuthedSupabase(req)` from `src/lib/supabase/api-auth.ts` instead of
`createClient()` directly. With a Bearer header it builds an anon-key
client carrying that token (so RLS still applies as the calling user) and
validates it with a real `getUser(token)` call; without one it falls back
to the normal cookie-based server client. Any new Route Handler the native
app might call should use this helper — a handler that only reads cookies
will 401 every native request. `/api/admin/*` is unaffected (shared-secret
cookie, web only).

### Hard navigation after an async mutation, not `router.push()`

A recurring, confirmed bug in this app/Next.js version: calling
`router.push(...)` immediately after an `await fetch(...)`/Supabase mutation
intermittently never commits the navigation — the URL doesn't change and
the old page just sits there, with no thrown error to catch. It's shown up
independently in the matrimonial profile edit flow and the admin login
page. The established workaround, applied both times, is a hard navigation
instead: `window.location.href = "..."` rather than `router.push(...)`.
If you're adding a redirect that immediately follows an async mutation and
it seems to intermittently "just not fire," reach for this before assuming
your own logic is wrong.

### Donate tab (`/donate`)

A bottom-nav tab listing trusted donation platforms (India and Global, from
`src/lib/donations.ts`) and community fundraisers members have shared. WePray
never handles money — every card links out to the platform itself. Members
share a fundraiser at `/donate/share` (protected): only https links on one of
the trusted platforms' hosts are accepted (`platformForUrl`), which also
limits the server-side Open Graph fetch in `src/lib/link-preview.ts` to those
hosts (redirects are followed by hand and re-checked at every hop).
`POST /api/moderation/fundraisers` inserts into `fundraisers` as the user
(RLS forces `pending_review`), re-fetches the preview itself rather than
trusting the client's image, and runs the full moderation pipeline on the
title, note, description and image. The og:image is served through a
Cloudinary fetch URL (≤800px, auto format) via `optimiseRemoteImage`, and
dropped if it's over Cloudinary's 10MB fetch limit — platform images can be
huge. `fundraisers` rows are unique per
community + URL. The native app's Donate tab mirrors this, using the same
routes via Bearer auth.

### Landing page at `/`, app at `/app`

`/` is a public landing page (`src/app/(marketing)/page.tsx`, no app
navbar, splash screen skipped). The app's home lives at `/app`
(`src/app/(main)/app/page.tsx`); every other app page kept its URL
(`/feed`, `/communities`, `/services/...`), so links and the native app are
unaffected. Anything that means "go to the app home" (post-login redirects,
the OAuth callback, the navbar logo/Home tab) points at `/app`. The PWA
manifest's `start_url` is `/app` with `scope` `/`, and the landing page
redirects standalone-mode visits to `/app` (`StandaloneRedirect`) so
copies installed before the move, and the TWA wrapper, still open the app.

The page itself is now the practice companion's: see "Landing page
journey" above. (Its earlier version led on community safety with an
animated AI-moderation demo; that was removed with the community features.)
The Google Play badge in `src/components/landing/get-the-app.tsx` links to
the listing via `PLAY_STORE_URL`. Icons, favicon and the Apple touch icon
all come from one artwork via `scripts/make-icons.mjs`.

### Search and sharing (SEO)

Every public page builds its metadata with `pageMeta()` (`src/lib/seo.ts`):
a keyword-led title plus " | WePray", a description clipped to 158
characters at a word boundary (what search results show), the canonical
URL, and an Open Graph / X card with the page's own URL. The root layout
deliberately sets no `og:url`, so shares of inner pages never point at the
home page.

- **Share image:** `public/og/wepray.jpg` (1200×630: the valley at dusk,
  the name, an English and a Hindi line), the default for every page.
  Jātaka tales and Dhammapada stories with a painting share the painting.
  The image was laid out in HTML with the site's fonts and captured with
  Chrome, so the Hindi renders properly.
- **Structured data** (`<JsonLd>` in `src/components/seo/json-ld.tsx`):
  BreadcrumbList on every content page; Article for prayers, guides,
  Jātaka tales, verses and commentary stories; ItemList for list pages; a
  Book with its 26 Chapters for the Dhammapada. The landing page adds
  WebSite, Organization, MobileApplication (with screenshots), the prayer
  list and the FAQ (FAQPage). `/app` is personal and has none.
- **Sitemap** (`sitemap.ts`): every prayer, guide, tale, chapter, verse and
  story, with the paintings as image entries. **Robots** keep out the CMS,
  admin, unsubscribe and the switched-off community pages.

### Blog (`/blog`)

Posts are plain data in `src/lib/blog.ts` (blocks of paragraphs, headings,
lists, a quote and a call to action, with `**bold**` and `[text](/path)`
inline), so the index, article page, generated share image
(`blog/[slug]/opengraph-image.tsx`), RSS feed (`/blog/rss.xml`) and
sitemap all read from one list. Adding a post means adding an entry — it's
statically generated at build (`dynamicParams = false`). Article pages emit
BlogPosting, BreadcrumbList and (when the post has FAQs) FAQPage JSON-LD,
and carry share buttons (WhatsApp first). Canonical, OG and sitemap URLs
come from `SITE_URL` (`src/lib/site-url.ts`), which must be the custom
domain: the Netlify subdomain also serves the site, and pointing canonicals
at it would get the duplicate indexed. The splash screen is skipped on
`/blog` like the other marketing pages.

### Media storage (Cloudinary)

All images and videos live on Cloudinary, not Supabase Storage. The client
asks `POST /api/media/sign` (cookie or Bearer auth) for a one-off signature
for a given media *kind* (`post-image`, `post-video`, `avatar`,
`community-cover`, `business-photo`, `job-photo`, `event-photo`,
`housing-photo`, `education-photo`, `matrimonial-photo` — one per old
bucket), uploads the file straight to Cloudinary, and stores only the
resulting URL in the database. The signature pins the folder
(`<kind>/<user_id>`) and allowed formats; `CLOUDINARY_API_SECRET` never
leaves the server. Stored URLs already carry delivery transformations —
images `f_auto,q_auto,c_limit,w_1600`, videos `q_auto` as `.mp4` — see
`toDeliveryUrl` in `src/lib/media.ts`. The native app uses the same route
and the same URL rules (`src/lib/media.ts` there).

Size limits (5MB images, 25MB/15s videos) are enforced client-side only;
Cloudinary's own per-plan upload caps are the server-side backstop. Old
Supabase Storage URLs from before the move keep working as long as those
buckets exist — `scripts/migrate-media-to-cloudinary.mjs` copies them over
and rewrites the URLs.

### Community feed companion posts

Matrimonial profiles and business, job, event, housing, and education
listings can each optionally publish a real row into the shared `posts` table, into
a community the author picks — reusing posts' existing likes, comments,
moderation, and deletion machinery for free instead of building a parallel
engagement system per listing type. `posts.post_type` (`standard |
matrimonial_profile | business_listing | job_listing | event_listing |
housing_listing | education_listing`) discriminates the row, paired with
one nullable FK column per type (`matrimonial_profile_id`,
`business_listing_id`, `job_listing_id`, `event_listing_id`,
`housing_listing_id`, `education_listing_id`) rather than a single polymorphic reference column, so
each FK can still point at its target table with real referential
integrity. `src/lib/community-feed-post.ts` centralizes this: per-type
content-formatting helpers (`matrimonialFeedPostContent`,
`businessFeedPostContent`, `jobFeedPostContent`, `eventFeedPostContent`,
`housingFeedPostContent`, `educationFeedPostContent`),
`isCommunityMember` (the author must actually belong to the community
they're posting into), and `upsertCommunityFeedPost`/
`syncCommunityFeedPostIfExists` — the latter keeps the companion post's
content in sync if the underlying listing is edited later, rather than
leaving a stale snapshot in the feed. `post-card.tsx` renders a
type-specific badge and links "Details" through to the listing's own page
(`/services/{businesses,jobs,events,housing,education}/[id]` or the matrimonial profile
view) rather than treating it as a plain text/image post.

### RLS is the actual enforcement layer — and it fails silently

Every real permission check in this app lives in a Postgres RLS policy, not
in application code. App code's job is to *reflect* what RLS will do (so
the UI doesn't show a button that's going to fail), not to be the source of
truth for who can do what.

The sharp edge: **a blocked `UPDATE`/`DELETE` returns zero rows affected,
not an error.** If you write `.update({...}).eq("id", x)` and only check
`{ error }`, a write silently blocked by a policy looks identical to a
write that succeeded. The fix used everywhere in this codebase: always
chain `.select()` after the mutation and check the returned row count —
`community-settings-form.tsx`'s `handleSave`/`handleDelete` are the
canonical example, with an inline comment explaining exactly this. This bit
twice during this app's development (community edit and delete both
originally missed it) before becoming a fixed convention — a new mutation
that doesn't do this should be treated as a bug.

One live inconsistency: `community-rules.tsx`'s save handler does **not**
follow this pattern (no `.select()`, no blocked-write detection) — currently
harmless only because its edit control is gated to admins client-side, but
worth fixing if that gating ever loosens.

### Status enforcement via `WITH CHECK`, not triggers

`posts` and `matrimonial_profiles` both carry a `moderation_status` column
(`pending_review | published | blocked`). Rather than a `before insert`
trigger that force-resets the column, the RLS policy's `WITH CHECK` clause
constrains what a client's own insert/update can set it to
(`pending_review`, always) — the only path to `published`/`blocked` is a
follow-up write from the service-role client after the AI check resolves.
This was a deliberate choice over a trigger specifically because
`matrimonial_profiles` is edited via `upsert`: a trigger firing on every
resave would revert an already-published profile back to pending on every
unrelated edit (changing your city, say). See `MODERATION.md` for the full
decision-logic writeup.

### Notifications: SECURITY DEFINER triggers, never app-inserted

The `notifications` table has no INSERT policy for regular users at all —
rows only ever come from `SECURITY DEFINER` trigger functions
(`notify_new_matrimonial_message`, `notify_moderation_decision`,
`notify_appeal_outcome`, `notify_new_comment`, `notify_new_like` — all in
`schema.sql`), which bypass RLS by design. A further `after insert` trigger
on `notifications` fans each new row out as a device push — see Push
notifications below.
`increment_member_count`/`decrement_member_count`/`increment_like_count`/
`decrement_like_count` are the same pattern applied to counters: no general
UPDATE policy grants a plain member the ability to bump `member_count` or
`like_count` directly, so a `security definer` RPC is the sanctioned
bypass. If a new feature needs a side-effecting write that no RLS policy
should grant broadly, this is the established shape for it — not a new
service-role Route Handler for something this narrow.

The matrimonial-message trigger also demonstrates the dedup pattern worth
reusing: it tries an `UPDATE` on an existing *unread* notification first
(bump `count`, refresh `created_at`) and only `INSERT`s if that affected
zero rows — so a burst of activity from one source collapses into one
badge-worthy row instead of piling up.

### Admin auth is a separate, simpler model — not Supabase Auth

`/admin/*` has nothing to do with Supabase Auth or the `profiles` table.
It's a single shared secret (`ADMIN_SECRET` env var) with no per-admin
accounts — `src/lib/admin-auth.ts` hashes the secret with a fixed salt
(`computeAdminToken`) and compares via `timingSafeEqual` on SHA-256 digests
(so a length mismatch can't throw and leak length). The token is stored as
an httpOnly `admin-token` cookie, deliberately scoped `path: "/"` rather
than `path: "/admin"` — the moderation action routes live at
`/api/admin/...`, a sibling path, not a sub-path, so a narrower cookie
scope would silently never reach them (this caused a real bug once: admin
approve/reject actions 401'd until both login and logout were fixed to use
`path: "/"`).

`proxy.ts` gates `/admin/*` **page** routes via this cookie. It does *not*
cover `/api/admin/*` Route Handlers — proxy matchers only see page paths —
so every admin API route re-implements the identical cookie check inline
(see `api/admin/moderation/[id]/route.ts`'s `isAuthed()`, with a comment
explaining exactly why it's duplicated rather than shared middleware).
There is no admin "user" row anywhere; this system never touches Supabase
Auth at all.

### `DEV_MODE`: a parallel, localStorage-backed mock

`NEXT_PUBLIC_DEV_MODE=true` plus a hardcoded phone/OTP pair
(`NEXT_PUBLIC_DEV_PHONE`/`NEXT_PUBLIC_DEV_OTP`) switches the entire
onboarding funnel and most of the main app over to a fixture-data mode that
never touches Supabase — useful for exercising the UI without a fully
configured Supabase project (real phone OTP delivery, notably, is not
configured in this project's `supabase/config.toml` today — SMS/Twilio are
both explicitly disabled — so `DEV_MODE` is currently the *only* way to
walk through phone signup end to end).

`src/lib/dev-auth.ts` keeps state in two `localStorage` keys (`dev_user`,
`dev_profile`) plus a plain (non-httpOnly) `dev-session` cookie — the
cookie exists purely so `proxy.ts`, which runs server-side and can't read
`localStorage`, has something to check for route-protection purposes.
`src/lib/dev-data.ts`/`src/lib/dev-matrimonial.ts` supply matching fixture
data for communities and matrimonial profiles.

This is a **per-page opt-in**, not a request-level mock: every screen in the
primary onboarding funnel and the most-used main-app surfaces has an
explicit `if (DEV_MODE) {...}` branch, but several deeper pages (community
detail, survey pages, matrimonial chat/invites/profile-detail) have no such
branch and always attempt a real Supabase call — which simply resolves to
"logged out" under `DEV_MODE` since no real session exists. Don't assume
`DEV_MODE` coverage is total; check the specific page.

### Route protection (`src/proxy.ts`)

Next.js 16 renamed `middleware.ts` to `proxy.ts` (`export function proxy()`
instead of `middleware()`) — see `node_modules/next/dist/docs/`, and see
`AGENTS.md`'s warning at the top of this repo about exactly this kind of
breaking rename. Functionally it's the same request-interception mechanism
under a new name.

Two independent gates, checked in order:
1. **Admin gate** — `pathname.startsWith("/admin")` (except `/admin/login`
   itself) checks the `admin-token` cookie and returns early, never
   touching Supabase.
2. **User gate** — for every other matched path, it builds a per-request
   Supabase SSR client and refreshes the session token. This refresh
   deliberately runs on *every* request that could carry a session, not
   just protected ones — otherwise a user who only ever browses public
   pages (home, communities, profiles) would never trigger a refresh and
   would silently get logged out when their ~1hr access token expired. It's
   skipped only when in `DEV_MODE` or when no `auth-token`-named cookie is
   present at all, to avoid a wasted round trip for anonymous visitors.

The protected-path list is explicit and short:
```
/communities/create, /posts/create, /settings, /notifications,
/signup-details, /pin, /select-communities, /profile/edit,
/services/matrimonial, /services/businesses/register,
/services/jobs/register, /services/events/register, /reels
```
plus any `/communities/*/manage` route. `/services/housing/register` and
`/services/education/register` are **not** in this list — those pages fall
back to a client-side `getUser()` check at submit time and redirect to
`/login` (see Known gaps). **Failing the check always
redirects to `/signup`, never `/login`** — worth remembering since it's an
easy default to get backwards.

### Testing methodology

There's no seeded test-fixture system and no mocked Supabase in tests.
Verification for anything involving real auth/data flow follows this
pattern (used repeatedly during this app's development):

1. Seed a real user via the service-role admin client:
   `admin.auth.admin.createUser({ email, email_confirm: true })` +
   a matching `profiles` row.
2. Get a real session via `admin.auth.admin.generateLink({ type:
   "magiclink", email })` + `anon.auth.verifyOtp({ token_hash, type:
   "magiclink" })`.
3. Inject that session into a fresh Playwright browser context as a
   `sb-{project-ref}-auth-token` cookie (base64url JSON, `"base64-"`
   prefix) — this makes the *real* production or dev-server UI treat the
   browser as genuinely logged in, no UI login flow needed.
4. Drive the actual UI with Playwright, then verify outcomes through
   **both** the UI and a direct database query — never one alone, since a
   200 response or "gone from the UI" can mask a silent partial failure
   (see the RLS-silent-no-op gotcha above).
5. Clean up seeded users/rows afterward (a recognizable `@test.<domain>`
   email pattern makes them easy to find and delete).

For verifying a production deploy actually went out: a bundle-hash check
(CSS or JS chunk filenames changing) only works for changes that touch
client-shipped code. Pure server-side logic changes (anything in
`src/lib/moderation/`, a Route Handler body) never change a client bundle
at all — for those, either hit a route that's new/changed and check its
actual response, or just re-run the functional test above against the
production URL once a reasonable build window has passed.

## Data model

All tables live in `supabase/schema.sql` (the up-to-date reference copy)
and are built up incrementally through `supabase/migrations/*.sql`. Every
table has RLS enabled; policies are summarized per-feature below rather
than repeated here.

| Table | Purpose |
|---|---|
| `profiles` | 1:1 with `auth.users`. Username, name, avatar, bio, DOB, gender, state/city, `pin_hash`, phone, `last_active_at`. |
| `communities` | Name, slug, description, cover, rules, `creator_id`, `member_count`. |
| `community_members` | `(community_id, user_id, role)` — role is `member \| moderator \| admin`. |
| `posts` | Title, content, image or video, `community_id`, `author_id`, `like_count`, `comment_count`, `moderation_status`, `post_type` + 6 nullable listing FK columns (see Community feed companion posts). |
| `post_likes` | `(post_id, user_id)`. |
| `comments` | Text, `post_id`, `author_id`, `parent_id` (nullable self-reference for replies), `moderation_status` — see Comments below. |
| `post_reports` | `(post_id, reporter_id)` unique, `reason`, `status` (`pending \| resolved \| dismissed`) — viewer-initiated reports, see Post reports below. |
| `matrimonial_profiles` | 1:1 per user (PK `user_id`). Full matchmaking field set — see the Matrimonial service section. |
| `matrimonial_invites` | Directional connection requests between two users. |
| `matrimonial_messages` | 1:1 chat, only after an accepted invite. |
| `matrimonial_shortlist` | Private per-user bookmark list. |
| `business_listings` | Directory listing for a business — see Directory listings below. |
| `job_listings` | Directory listing for a job opening — see Directory listings below. |
| `events` | Directory listing for an event — see Directory listings below. |
| `housing_listings` | Property for sale or rent, owned by `owner_id` — see Directory listings below. |
| `education_listings` | Tuition, class, or course, owned by `owner_id` — see Directory listings below. |
| `notifications` | In-app notification center — DB-trigger-populated only, see above. 6 `type` values, see Notifications below. |
| `push_tokens` | Expo push tokens for the native app, keyed by token (a user can have several devices), `platform` (`ios \| android`). Users manage only their own rows. |
| `moderation_logs` / `moderation_queue` / `user_trust_scores` / `moderation_appeals` | Full detail in `MODERATION.md`. |
| `survey_responses` | `(survey_id, user_id)` unique, `answers` jsonb. Survey *questions* live in code (`src/lib/surveys.ts`), not the DB. |

## Community features (switched off)

Everything below describes the community platform, which is switched off
(`src/lib/features.ts`). Kept because the code, data and APIs remain.

### Auth & onboarding

Two entry paths converge on the same funnel:

- **Phone OTP**: `signup`/`login` pages call `supabase.auth.signInWithOtp
  ({ phone })`, stash the phone + intent (`signup`/`login`) in
  `sessionStorage`, and route to `/otp`. `/otp` calls `verifyOtp` and then
  branches: a signup OTP always goes to `/signup-details`; a login OTP goes
  home if a profile already exists, or falls back to `/signup-details`
  for a verified-but-incomplete signup.
- **Google OAuth**: `google-button.tsx` → `signInWithOAuth` →
  `/auth/callback` (a real route, not a group, since the OAuth provider
  redirects there directly) → the identical "does a profile exist" check
  and the same fork.

From there both paths share: **`signup-details`** (name/username/DOB/
gender → state/city → optional avatar, a 3-step wizard) → **`pin`**
(creates a 4-digit PIN, hashed via SHA-256 into `profiles.pin_hash`) →
**`select-communities`** (join one or more to seed the home feed) → `/`.

Two things worth flagging precisely: the PIN is currently **write-only** —
nothing anywhere reads `pin_hash` back to gate a later app open, so despite
the "Create PIN for future login" copy, there is no PIN-entry screen yet;
it's captured and stored but not wired into any check. And real phone OTP
delivery is not currently configured (`supabase/config.toml` has SMS/Twilio
explicitly disabled) — `DEV_MODE` is the practical way to exercise this
flow today.

`/onboarding` is not a forced landing page for new anonymous visitors — an
anonymous user hitting `/` sees the real home feed rendered logged-out.
`/onboarding` is specifically where both logout handlers send you.

### Communities

**Membership limit: 5 communities per member.** Enforced by the
`trg_community_membership_limit` trigger on `community_members` (advisory
lock per user, so concurrent joins can't slip past; re-upserting an existing
membership isn't counted). Every join path hits it — Join buttons, onboarding's
picker (which also caps selection at 5 in the UI), and community creation,
which pre-checks the count first so a community is never created without its
creator. `MAX_COMMUNITIES` / `COMMUNITY_LIMIT_MESSAGE` in `src/lib/community.ts`
mirror it for the UI (and in the native app's copy).

Anyone can create one (any authenticated user, no approval gate) — the
creator becomes its sole `admin` via a `community_members` insert with
`role: "admin"`. Roles: `member` (can post, like, leave), `moderator` (can
also delete other members' posts and remove plain members),
`admin` (all of the above, plus edit community settings/rules, change
roles, remove moderators, and delete the whole community). An admin/mod
distinction that's easy to miss: **moderators can reach `/communities/{id}
/manage`** (the staff gate is `role !== "member"`), but only see the member
list there — the Settings tab is admin-only specifically
(`canEditSettings = role === "admin"`), a narrower check than the page-level
gate.

The home feed (`(main)/page.tsx`) is exactly the union of posts from
communities the viewer has joined, ordered by recency — not global, not
algorithmic. Community deletion cascades: deleting a community cascades to
its posts, memberships, likes, and comment rows via `on delete cascade`
foreign keys.

One RLS gap worth knowing: the community-join INSERT policy checks
`auth.uid() = user_id` but doesn't constrain the `role` column being
inserted — the UI always sends `"member"`, but nothing at the database
layer stops a crafted request from self-inserting as `"admin"`. Also,
community *creation* is not moderation-gated (no precheck on the initial
description/cover), while *editing* those same fields later through
settings is — an inconsistency worth resolving if it matters for your use
case.

### Search

`/search?q=...` is a server component that fans out `ILIKE` queries in
parallel across `communities`, `posts`, `business_listings`, `job_listings`,
`events`, `housing_listings`, and `education_listings`, then renders one
section per entity type using each type's existing card component
(`CommunityCard`, `PostCard`, `BusinessListingCard`, `JobListingCard`,
`EventListingCard`, `HousingListingCard`, `EducationListingCard`) — no new
rendering logic, just reuse. No Postgres full-text search infrastructure
exists (no `tsvector` columns, no GIN indexes); this deliberately uses
plain `ILIKE '%term%'` instead, since standing up FTS wasn't warranted for
the data volume this app has today. RLS is relied on entirely for
visibility — the same policies that already scope `posts`/listings to
`published`-or-own apply unchanged to search results, so no extra
`moderation_status` filtering happens client-side.

The query text is never interpolated into a PostgREST `.or()` filter string
raw — `.or()` parses its argument as a small filter DSL (commas separate
conditions, `.` separates column/operator/value), so raw user text in it is
both a correctness bug (literal `%`/`_` wildcards, embedded commas
splitting into unintended extra conditions) and a filter-injection risk.
`src/lib/search.ts`'s `ilikeCondition`/`orConditions` escape both layers —
backslash-escaping ILIKE wildcards, then double-quoting the value per
PostgREST's own escaping rules — before building any `.or()` string. Reuse
that helper for any new `.or()` filter built from user input; don't
interpolate directly.

Matching one of the 8 `COMMUNITY_SERVICES` labels (substring match, either
direction — see `src/lib/community-services.ts`, extracted from the home
page specifically so `/search` could reuse the same array) surfaces a
"Jump to service" quick-link row above the result sections, since the home
page's search placeholder specifically promises "searching Community
services."

The `/communities` page has its own, narrower search (community
name/description only) that filters that page in place via a `?q=` param
rather than navigating to `/search` — a deliberate UX difference, not an
oversight: the home page's search is global-intent, the communities page's
is scoped to what's already being browsed there.

### Posts & feed

`create-post.tsx` never inserts into `posts` directly — it POSTs to
`/api/moderation/posts`, which inserts (forcing `pending_review` per the
WITH CHECK convention above), runs the moderation pipeline, and flips
status immediately if the AI resolves synchronously. There is **no UPDATE
policy on `posts` at all** — posts are immutable after creation from a
client's perspective; the only thing that ever changes post-insert is
`moderation_status`, exclusively via the service-role client. Likes
(`post_likes`) work the same way for the same reason: no UPDATE policy on
`posts` means `like_count` can only move through the `security definer`
`increment_like_count`/`decrement_like_count` RPCs.

`post-card.tsx` guards the like toggle with an in-flight `liking` boolean
so a fast double-click can't fire two overlapping increment/decrement calls
and leave the count and the viewer's own `post_likes` row out of sync (the
bug this replaced) — the heart icon is filled/unfilled from the viewer's
own like row, not just from `like_count`. A per-post "•••" menu (rendered
for every signed-in viewer, not just the author) offers Report Post to a
non-author and Delete Post to the author or a community moderator/admin.

The home feed is rendered by a single Postgres RPC (added as part of the
page-load performance work) rather than the app issuing several sequential
queries per page — see Performance below.

On a profile, a user's own published posts render as an Instagram-style
grid (`profile/[username]`); clicking a tile opens
`/profile/[username]/posts/[postId]`, a full-screen post viewer that
continues scrolling into the rest of that user's post grid from that
point, rather than being a dead-end single-post page.

### Comments

Full moderated comments feature, following the same shape as posts: the
comment textbox in `post-comments.tsx` POSTs to a moderation Route Handler
rather than inserting into `comments` directly, forcing `pending_review`
per the `WITH CHECK` convention and running the standard moderation
pipeline. `posts.comment_count` only increments when a comment actually
becomes visible (published immediately, or later approved out of the
queue) — never at the moment of submission — so the on-card count can't
run ahead of what a viewer can actually see. A `notify_new_comment`
`SECURITY DEFINER` trigger notifies the post's author, following the same
dedup-on-unread pattern as the matrimonial-message trigger described
above (a burst of comments from the same commenter collapses into one
notification row rather than one per comment). Held/blocked comments
behave exactly like held/blocked posts: visible only to their own author
until a human reviewer or the AI resolves them.

**Replies** are single-level threads: `comments.parent_id` points at a
top-level comment, and the UI only offers "Reply" on top-level comments.
The column itself doesn't enforce that depth limit — it's a plain
self-reference. Replies go through the same `/api/moderation/comments`
route (with a `parentId` field), which rejects a `parentId` that belongs to
a different post so a reply can't be threaded onto an unrelated post's
comment. Deleting a top-level comment cascades to its replies (`on delete
cascade`); `post-comments.tsx` drops them from local state and decrements
`comment_count` once per removed published comment. When a reply is
published, `notify_new_comment` notifies the **parent comment's author**
with a `comment_reply` notification instead of notifying the post author.

### Post reports

A viewer can report any post they don't author from its "•••" menu, giving
the same admin moderation queue a second way for content to arrive besides
an AI hold — see `MODERATION.md`'s "Reviewing content" section for the
full mechanics (the `post_reports` table, its unique-per-reporter-per-post
constraint, and the `enqueue_post_report_for_review` trigger). A report
never auto-hides or auto-blocks a post by itself; it only guarantees a
human looks at it.

### Directory listings (business, jobs, events, housing, education)

Five parallel directory verticals living under `/services/{businesses,
jobs,events,housing,education}`, all following the identical shape: a
listing table (`business_listings` / `job_listings` / `events` /
`housing_listings` / `education_listings`) owned by its creator,
a public browse/detail view, an edit page gated to the listing's owner
(`organizer_id`/equivalent, checked server-side — see
`services/events/[id]/edit/page.tsx` for the canonical shape: redirect to
the detail page if the viewer isn't the owner), full-pipeline moderation
on text fields and photos exactly like posts and matrimonial profiles, and
an optional companion post into a community feed via the shared
`community-feed-post.ts` module (see Community feed companion posts
above). Events additionally register `/services/events/register` as a
protected route (`proxy.ts`) and get their own `event-photo` media kind.

Health Care ("List a Health Service", `/services/health`) follows the
Education pattern exactly: `health_listings` table, `src/lib/health.ts`
(provider types, specialties, consultation mode In-person/Online/Both —
Online clears address and PIN code), `/api/moderation/health-listings`,
a `health_listing` companion feed post, and a `health-photo` media kind.
Every health page shows `HEALTH_DISCLAIMER` (credentials aren't verified;
call 108/112 in an emergency). Its register page is route-protected.

Legal Aid ("List a Legal Service", `/services/legal`) is the same again,
copied from Health Care with `practice_area` in place of `specialty`:
`legal_listings`, `src/lib/legal.ts` (in the native app `src/lib/legal-aid.ts`,
since `legal.ts` there holds the Terms/Privacy text), `/api/moderation/legal-listings`,
a `legal_listing` companion feed post and a `legal-photo` media kind. Every
page shows `LEGAL_DISCLAIMER` (credentials aren't verified, listings aren't
legal advice, NALSA helpline 15100). A fee of 0 displays as "Free".

Housing ("Post a Property") and Education ("Post a Class/Course") are the
newest two and are reached from the home page's Housing and Education
service tiles. Each has its own media kind (`housing-photo`,
`education-photo`, uploads scoped to a `{user_id}/` folder) and a
`src/lib/{housing,education}.ts` module holding the option lists, a
`sanitize*ListingBody` helper (shared column list for create and edit), and
the text sent to moderation. `updated_at` on both tables is set by a
`before update` trigger, not app code. Housing clears `rent_frequency` for
"For Sale" listings; Education clears `address_line1` for Online classes.
Unlike the other three verticals, these two **don't have an edit page yet**
(browse, detail, and register only) and their register pages aren't in
`proxy.ts`'s protected list.

### Profiles

View (`profile/[username]`) is public; edit (`profile/edit`) covers name,
username, bio (160 char cap), DOB, gender, state/city, and avatar. Two
fields are moderation-gated via `/api/moderation/precheck` before saving:
bio and avatar — see `MODERATION.md`'s "precheck" tier. One loose end: the
avatar file is uploaded to Cloudinary *before* the precheck call
resolves, so a blocked avatar can be left sitting there even though
the `profiles.avatar_url` column update itself is skipped (the decision is
still logged either way).

### Notifications

Polling, not realtime — there is no Supabase Realtime/websocket
subscription anywhere in this codebase. The navbar polls an unread count
every 20 seconds (`NOTIFICATIONS_POLL_MS`), a `head:true, count:"exact"`
query that fetches zero rows. Simply visiting `/notifications` marks
everything read server-side before the page renders (no explicit "mark
read" action needed); the navbar badge also clears instantly on navigating
there rather than waiting for the next poll tick.

Six notification types exist (new matrimonial message, moderation
decision, appeal outcome, post comment, comment reply, post like), all inserted
exclusively by `SECURITY DEFINER` DB triggers, never app code — see the
pattern above. The two post-engagement types batch differently, and the
difference is deliberate, not an inconsistency: a comment notification
dedups per **same commenter** (someone leaving several comments in a row
collapses to one unread row, updating its count/timestamp), while a like
notification dedups per **post**, not per liker — the row's `actor_id`
updates to whoever liked most recently regardless of who liked before, so
"Alice and 3 others liked your post" always names the latest liker rather
than the first one. A reply notification (`comment_reply`) dedups the same
way as a comment notification — per replier, on the same post link.
`Notification.type` in `src/lib/types.ts` is a proper union of all six
string literals, matching the DB check constraint.

### Push notifications (native app)

The web app itself still only polls. Device push exists for the native app:

1. The native app registers its Expo push token by writing to
   `push_tokens` directly (RLS: own rows only).
2. `notify_push_on_new_notification()`, an `after insert` trigger on
   `notifications`, makes a fire-and-forget `net.http_post` (pg_net) to the
   `send-push` Edge Function with the new row's id. Because pg_net is
   async, a slow or failed push never blocks or fails the notification
   insert.
3. `supabase/functions/send-push/index.ts` checks the `x-webhook-secret`
   header against its `PUSH_TRIGGER_SECRET` secret (the function is
   deployed with `--no-verify-jwt`, so this is its only auth), loads the
   notification, the recipient's tokens, and the actor's name via the
   service-role key, and sends one message per device to Expo's push API
   with `data.url` set to the notification's `link`.

`send-push`'s `messageFor()` duplicates the notification wording from
`notification-row.tsx` (and the native app's notifications screen) by hand
— it runs in Deno with no shared import. **When adding a notification type,
update all three**, plus the `notifications_type_check` constraint and
`Notification.type`.

pg_net on Supabase lives in the `net` schema, so the call is
`net.http_post(...)`. The first push migration used
`extensions.net.http_post` and made every notification insert fail until
`20260922131500_fix_push_trigger_schema.sql` fixed it.

### Bottom navigation

`src/components/layout/bottom-nav.tsx` is a static, flat tab bar (icon +
label, fixed to the viewport bottom), styled after LinkedIn's mobile nav.
This is the nav rendered everywhere in the live app today. Tabs: Home,
Feed, Post (centre), Donate, Profile (Communities is in the hamburger drawer
and on your profile) — the post feed lives on its own `/feed`
page, while Home holds the greeting, community services, and surveys.

The original bottom nav, `src/components/floating-nav/`, was a custom
drag-to-dock, tap-to-expand physics widget — Framer Motion primitives
(`motionValue`, `useAnimationFrame`) driving a hand-rolled damped-spring
integrator, three modes (idle/dragging/expanded), position persisted to
`localStorage`. It's **no longer used by any production route** — it still
exists in the tree, still works, and is still reachable at the standalone
`/dev/floating-nav-demo` playground, but nothing user-facing renders it
anymore. Left in place as dead code rather than deleted, in case the
physics-dock interaction is revisited later; don't be misled by its
continued presence into thinking it's still live.

### Splash screen

`src/components/splash/splash-screen.tsx`, mounted once in the root layout,
so it plays on a full page load only, never on client navigation, and not on
the landing page, blog, survey, unsubscribe page or CMS. It's the **lotus
portal**: dark water, a bud rises with ripples, three rings of petals open in
3D, the golden centre bursts with light, the Dharma wheel spins out with the
name, and the camera dives through it into the app (about 4 s; tap to skip).

- The art is seven pieces painted on magenta and keyed out by
  `scripts/process-lotus-splash.mjs` into `public/splash/lotus/` (and the
  same files in `native/assets/splash/`).
- The motion is pure CSS ("Lotus splash" in `globals.css`), timed from
  `LOTUS` in `src/lib/splash.ts`, which the Android splash uses too.
- An inline script marks the art ready once every image has loaded; until
  then the scene stays hidden and paused, so a half-loaded image is never
  shown. If the art isn't ready within 2.6 s, the splash steps aside; an
  8 s CSS fallback hides it even without JavaScript.
- Its rendered shape never depends on client-only values (reduced motion
  only changes timing, and shows the last frame), because branching the
  markup on `useReducedMotion()` once broke hydration and left the splash
  stuck on screen.
- `SPLASH_LAYERS` (the earlier sunrise painting) is still used by the
  welcome flow and the landing companion card.

### Matrimonial service

An opt-in matchmaking feature layered on top of the base profile system.
Eligibility is gender-gated (`profiles.gender` must be exactly `"Male"` or
`"Female"`) and visibility is community-scoped: browsing only ever surfaces
opposite-gender members who share at least one community with the viewer,
enforced by RLS (an `EXISTS` self-join on `community_members`), not just
hidden in the UI.

Flow: create a matrimonial profile (full name, DOB, time/place of birth,
city, Mangalik Dosh, income bracket, marital status, education, employment
status, "profile created by," free-text about-me capped at 500 chars, up to
5 photos) → browse eligible profiles → send an invite
(`matrimonial_invites`, directional, one row per ordered pair, re-sendable
after a decline by updating the same row back to `pending`) → once
accepted, chat opens (`matrimonial_messages`, simple optimistic-send + ~6s
poll, no websockets — consistent with the rest of the app never using
Realtime). A private per-user shortlist (`matrimonial_shortlist`) is a
bookmark with no eligibility check of its own. Full pipeline moderation
applies to about-me text and photos, following the same `WITH CHECK`
pending/published pattern as posts (chosen over a trigger specifically
because this table is edited via `upsert` — see the convention above).
Gender itself is deliberately **not** duplicated onto the matrimonial
profile row; it's always read from `profiles.gender` so there's one source
of truth feeding both display and the RLS eligibility rules.

### Content moderation

Fully documented in **`MODERATION.md`** — scope, the two enforcement tiers
(full pipeline vs. precheck), decision logic and thresholds, auto-suspend,
appeals, and known limitations (public media URLs making a
not-yet-approved image's exact URL technically reachable before review;
no per-admin reviewer identity, since admin auth has no individual
accounts). Read that file directly rather than a summary here — it stays
current on its own.

### Admin console

`/admin/*` — Dashboard (user tracking), Moderation (pending review +
appeals queue), Communities (list + delete any community), Surveys
(response viewer). Entirely separate chrome from the main app
(`admin/layout.tsx`'s own dark-themed shell + `AdminNav`), and entirely
separate auth (the shared-secret cookie model above, not Supabase Auth).
Every admin page is a Server Component calling the service-role client
directly — no separate Route Handler needed for read-only views; Route
Handlers only exist for the actual mutations (approve/reject a queued
item, approve/deny an appeal, delete a community). Deleting a community
here uses the service-role client specifically because an admin has no
`community_members` row (and thus no RLS-granted delete right) of their
own on an arbitrary community — cascades the same way a self-service
delete by the community's own admin would (posts, memberships, likes,
comments via `on delete cascade`).

### Performance

Two distinct fixes, both aimed at cutting redundant network round trips
rather than changing what any page renders:

- **`getUser()` → `getSession()` delegation.** See "Three Supabase
  clients" above — the short version is `server.ts`'s `getUser()` now
  reads the already-validated session out of cookies instead of making its
  own Auth-server round trip, since `proxy.ts` already made that real call
  earlier in the same request.
- **Fewer sequential round trips per page.** PostgREST can't express "rows
  whose FK is in the result of a subquery" as a single `.from(...)`
  filter, so a few pages used to fetch an intermediate ID list first and
  then a second, dependent query — a waterfall, not a single request. Two
  fixes for the same underlying shape: the home feed now calls a Postgres
  RPC, `get_home_feed(p_user_id, p_limit)` (`security invoker`, so RLS on
  `posts` still applies as the calling user), which does the "communities
  I've joined → posts in those communities" join server-side in one
  statement; the profile page and the matrimonial browse page instead use
  an `!inner` embed (e.g. `posts` filtered via
  `profiles!posts_author_id_fkey!inner(*)` + `.eq("profiles.username",
  ...)`), which lets PostgREST filter on a joined table's column within a
  single query. Either way, the page's independent queries (profile, posts,
  memberships, likes, etc.) now all fire together inside one `Promise.all`
  instead of some of them waiting on an earlier one to resolve first.

Measured combined effect: roughly a 30% reduction in server-rendered
page load time. Netlify's own serverless cold-start/warm-request overhead
(observed separately, roughly 5s cold / 700-900ms warm) is a hosting
characteristic, not an application bottleneck, and was deliberately left
uninvestigated further as out of scope for this pass.

### Surveys

Two home-page survey cards, backed by `src/lib/surveys.ts` (question
definitions live in code, mirroring how `COMMUNITY_SERVICES` is also a
plain code array — only submitted *answers* need a database row). Four
question types (rating, single-choice, multi-choice, free text) rendered
by one shared dynamic form component. One response per user per survey,
enforced by a DB unique constraint and checked server-side before insert
(friendly 409, not a raw Postgres error). Home page cards flip to a
"Submitted" state once completed. Admin visibility shows both an aggregate
breakdown per question (option percentages, average rating) and every
individual response with its respondent.

**Public feedback survey (`/survey`).** Separate from the in-app surveys
above: open to anyone, no account needed, linked from the landing page.
Questions live in `src/lib/feedback-survey.ts` (`sanitizeFeedback` keeps
only known question ids and allowed values). `POST /api/feedback` writes to
`public_feedback` with the service-role client — the table has RLS on and
no policies, so clients can't read or write it directly. Spam protection is
a honeypot field plus a limit of 5 submissions per hour per SHA-256-hashed
IP (the raw IP is never stored). If the submitter is signed in, the row is
linked to their profile. Admins review responses, per-question summaries,
and free-text suggestions at `/admin/feedback`, with a CSV download.


### Terms, Privacy Policy and Contact us

The Terms & Conditions and Privacy Policy text lives in
`src/lib/legal-docs.ts` (rendered by `/terms` and `/privacy`); the native app
mirrors it word for word in its `src/lib/legal.ts` — update both together.
Both documents name the **Contact us** form (`/contact`, linked from Settings
in both apps; `?topic=privacy` preselects a topic) as the way to reach us.
`POST /api/contact` accepts messages signed in or not (honeypot + 5/hour per
hashed IP) into `contact_messages` (service-role only, like
`public_feedback`), and admins triage them at `/admin/contact` (Messages),
marking each resolved or reopening it via `PATCH /api/admin/contact/[id]`.

### Blocking, reporting people, and Terms acceptance (Google Play UGC)

Required by Google Play's user-generated-content policy (migration
`ugc_safety`). **Blocking** is a `user_blocks` row; RESTRICTIVE RLS policies
(ANDed onto the permissive ones) then hide the blocked person's posts,
comments, notifications and matrimonial messages from the blocker, stop them
commenting on the blocker's posts, and stop matrimonial contact both ways
(`is_blocked_between`, SECURITY DEFINER). Because it's enforced in RLS, the
SECURITY INVOKER `get_home_feed` and every other query are filtered with no
app-side filtering — callers just refresh after blocking. **Reporting people
or a comment** inserts into `user_reports` (post reports keep using
`post_reports` and the moderation queue); admins triage at `/admin/reports`.
**Terms acceptance** is `profiles.terms_accepted_at`: set by the signup
checkbox, and `TermsGate` (web) / `TermsConsentScreen` (native) asks existing
members once. `/delete-account` is the public account-deletion page Play
requires in addition to Settings → Delete Account.

### Google Play policy pages

Public pages whose URLs are entered in Play Console declarations, so their
paths must not change:

- `/privacy` — the privacy policy URL.
- `/delete-account` — account deletion. Its `#delete-some-data` section is
  the partial-deletion link on the Data safety form; it lists only what
  members can genuinely delete themselves and routes everything else to the
  Contact form, so keep it in step with the delete actions that exist.
- `/child-safety` — the published standards against child sexual abuse and
  exploitation that Play's Child Safety Standards policy requires of social
  apps. It commits the operators to removing CSAE, disabling the accounts
  involved and reporting to the authorities (India's National Cybercrime
  Reporting Portal, and NCMEC where applicable); reports reach them via
  in-app reporting and the Contact form's `safety` topic. Linked from the
  landing footer and Settings → Legal.
- `/contact` — also the feedback URL shown to Play testers.

These are server-rendered and outside `protectedPaths`, so they open without
signing in, which Play requires.
## Known gaps and inconsistencies

Collected here so they're easy to find in one place rather than buried in
each feature section above:

**Practice companion**

- **Drafts awaiting review**: the Dhammapada's Hindi translations,
  explanations and reflections, the commentary stories and the Jātaka
  retellings are labelled as drafts until reviewers approve them. The
  Dhammapada and its stories aren't in the CMS yet, so approving them needs
  that first.
- **Commentary story paintings** aren't made yet (`COMMENTARY_ART` is
  empty); stories show a verse-number seal. Prompt:
  `dhammapada-stories-art-prompt.txt` kept with the art sources, outside the
  repository.
- **Only Google sign-ins are logged** in the activity log (in
  `auth/callback`). Phone and email sign-ins still show their last sign-in
  on the Users page, from Supabase.
- **Emails are collected but not sent**: there's no sending service yet.
  Any email must include the person's unsubscribe link from the export.
- **Android meditation sounds stop if the screen locks**, because the
  timer runs in JavaScript; "Keep screen on" is on by default, and the
  ending still arrives as a notification.
- **Dhammapada verse pages aren't in the web offline download** (423
  pages); they're kept once visited. The app has everything built in.
- **Splash and icon art are 512 px or so at source**; the 1024 px Android
  icon is scaled up. A larger source can be dropped into
  `scripts/data/logo/` and `scripts/make-icons.mjs` rerun.
- **Hydration warning**: the root `<html>` gets `data-splash` from the
  splash's inline script before React hydrates, which React reports on
  every full load. Harmless, but it adds noise when looking for real
  hydration errors.
- **Lint**: older community files carry about 19 known lint errors, so lint
  the files you change rather than the whole tree.

**Community platform (switched off)**

- **PIN is captured but never verified** — `profiles.pin_hash` is written
  once at signup and never read back anywhere. No PIN-entry/app-lock screen
  exists yet.
- **Phone OTP delivery isn't configured** — `supabase/config.toml` has
  SMS/Twilio explicitly disabled. `DEV_MODE` is the only way to exercise
  phone signup today.
- **Community role escalation via direct API call** — the
  `community_members` insert policy doesn't constrain the `role` column,
  only `user_id`. The UI never sends anything but `"member"`, but nothing
  in the database stops a crafted request from self-admitting as `"admin"`.
- **Community creation isn't moderation-gated; editing the same fields
  later is** — no precheck on the initial description/cover at creation
  time, but a precheck runs on both when edited afterward.
- **`community-rules.tsx`'s save handler skips the blocked-write check**
  that every other settings mutation uses (no `.select()` + row-count
  check) — currently harmless only because the edit control itself is
  admin-gated client-side.
- **Avatar upload can leave an orphaned file on Cloudinary** — the
  file uploads before the moderation precheck resolves; a blocked result
  skips the `profiles.avatar_url` update but not the upload itself.
- **The "Remember me" checkbox on login/signup is inert** — rendered
  `defaultChecked`, wired to nothing.
- **Search uses `ILIKE`, not Postgres full-text search** — see the Search
  section above. Fine at current data volume; revisit if result quality or
  query latency becomes a problem as tables grow.
- **Post reporting has no rate limit beyond the unique-per-reporter-per-post
  constraint** — a single user can still report many different posts in
  quick succession; nothing throttles report volume itself, only duplicate
  reports of the same post by the same reporter.
- **The original `FloatingNav` physics dock is unused dead code** —
  superseded by the static `BottomNav` (see Bottom navigation above) but
  left in the tree, still reachable at `/dev/floating-nav-demo`, in case
  the interaction is revisited. Don't assume it's live; check which
  component a given layout actually renders.
- **`supabase/schema.sql` is behind the migrations** — it doesn't yet
  include `housing_listings`, `education_listings`, `push_tokens`, their
  storage policies, or the push trigger. The migrations are the source of
  truth for those until `schema.sql` is caught up.
- **Housing/Education register pages aren't route-protected** and those
  two verticals have no edit page — see Directory listings above.
- **The push trigger hardcodes the project URL and webhook secret** in the
  migration SQL (and so in git history), rather than reading them from
  Vault or a config table. Rotating the secret means a new migration plus
  `supabase secrets set PUSH_TRIGGER_SECRET=...`. `send-push` also skips
  the secret check entirely if `PUSH_TRIGGER_SECRET` is unset.
- **Push notification text is duplicated in three places** (web
  `notification-row.tsx`, `send-push`, the native app) and kept in sync by
  hand. The push title is also a hardcoded brand string in `send-push`.
- **Members can't delete everything they create themselves** — posts,
  comments (web only; the native app has no comment delete), the
  Matrimonial profile and business/job/event listings can be deleted, but
  fundraisers and housing, education, health and legal listings can't; the
  `/delete-account#delete-some-data` page sends those to the Contact form.
- **Matrimonial chat messages aren't moderated** — posts, comments, media,
  profiles, listings and fundraisers go through moderation; chat only has
  block and report. Declared as "no chat moderation" in the Play content
  rating.
- **No dedicated child-safety report reason** — `post_reports` and
  `user_reports` offer spam/harassment/inappropriate/(misinformation or
  impersonation)/other, so a child-safety concern arrives as one of those
  and isn't prioritised automatically.
- **Age and parental consent aren't verified** — the Terms allow 13+ with a
  guardian's consent, but signup asks for neither.
- **Stale push tokens are never pruned** — `send-push` ignores Expo's
  response, so a token for an uninstalled app stays in `push_tokens`.

## Deployment & operations

- **Migrations**: `npx supabase migration list` shows local-vs-remote
  status; `npx supabase db push` applies pending ones (prompts for
  confirmation, applies transactionally). `supabase/schema.sql` is kept as
  a full, current reference copy alongside the incremental migration files
  — update both when adding a table/policy.
- **Environment variables**: `.env.local` for local dev (gitignored;
  `.env.example` is explicitly un-ignored via a `.gitignore` negation, so
  it stays a checked-in template). Production env vars are configured
  separately in Netlify's dashboard — entirely disconnected from
  `.env.local`, nothing to sync automatically.
- **Cloudinary**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
  `CLOUDINARY_API_SECRET` must be set in Netlify (and `.env.local`) or
  every upload fails with "Uploads aren't configured yet." The native app
  signs through the production site, so this route must be deployed
  before a native build that uses it ships.
- **Edge Functions**: `send-push` deploys separately from the Next.js app:
  `npx supabase functions deploy send-push --no-verify-jwt`, with
  `PUSH_TRIGGER_SECRET` set via `npx supabase secrets set`. It must match
  the value in the push trigger.
- **Android app links**: `public/.well-known/assetlinks.json` holds the
  native Android app's signing-key SHA-256 fingerprint. It must be updated
  whenever the signing key is regenerated, or verified links stop opening
  in the app.
- **Google Play**: the Android app is `native/` in this repository
  (package `in.wepray.app`). Release steps are in `README.md`: raise
  `version` and `versionCode` in `native/app.json`, regenerate the Android
  project, build the bundle. Signing uses the upload key from
  `~/.gradle/gradle.properties` (via `native/plugins/with-release-signing.js`);
  Play App Signing holds the final key, so `assetlinks.json` needs the
  **Play app-signing** SHA-256 (Play Console → App integrity) as well as the
  upload key's. Play reviewers sign in with a dedicated reviewer account
  whose credentials are kept with the upload key, never in git. Every
  release needs a higher `versionCode`. `android-twa/` is the earlier web
  wrapper and is no longer built.
- **CMS scheduler**: `netlify/functions/cms-scheduler.mts` calls
  `/api/cms/cron` hourly (authenticated with a token derived from
  `ADMIN_SECRET`).
- **Deploys**: push to `main` → Netlify builds and deploys automatically.
  Verifying a deploy actually went live: for changes that touch
  client-shipped code, a CSS/JS bundle-hash change is a reasonable signal;
  for server-only logic changes, that signal doesn't move at all — check
  functional behavior directly instead (see Testing methodology above).
