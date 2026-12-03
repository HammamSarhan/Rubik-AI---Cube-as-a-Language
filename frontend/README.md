# RUBIK AI — Cube as a Language

A responsive creative studio built with React, Vite, Tailwind CSS, Firebase, and Three.js. The cube, analysis, and visual mapping run locally. Gemini powers the conversation and cube interpretation. Cloudflare Workers AI generates the images.

## Run locally

From this directory:

```sh
npm install
npm run dev
```

The Vite development server exposes `/api/chat` and `/api/image` as server-side proxies. It reads the existing local `.env` names `api-gemini`, `cloudflare`, and `accountId`. These keys never enter the browser bundle. Keep `.env` private; `.gitignore` excludes it.

Firebase settings can keep the existing names (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) or use the `VITE_FIREBASE_*` names in `.env.example`. Firebase web config values identify the project; Authentication and Firestore Rules protect user data.

## AI deployment

### Gemini without a Cloudflare Worker

In production, when `VITE_AI_GATEWAY_URL` is empty, chat and cube interpretation automatically use Firebase AI Logic. You can also force this path with `VITE_GEMINI_TRANSPORT=firebase`. Photos, chat history, and verified solution moves are preserved. The SDK uses the Firebase project's managed Gemini backend; the private `api-gemini` key is not included in the frontend.

Before publishing this mode:

1. Open Firebase Console → AI Services → AI Logic → Get started and select **Gemini Developer API**. Complete the setup so that Firebase enables the required APIs and managed key.
2. Register the web app in **App Check** with reCAPTCHA Enterprise, allow the Firebase Hosting domains, and put the public site key in `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` in the local environment. Keep enforcement enabled. For local testing, use a registered App Check debug token.
3. Run `npm run deploy:hosting`. The model defaults to `gemini-3.5-flash-lite`; set `VITE_GEMINI_MODEL` if the Firebase project requires a different supported model.

The Gemini Developer API is available on Spark subject to its quotas; Blaze projects use paid pricing. AI Logic activation, App Check registration, and quota are controlled in Firebase Console. A successful frontend deploy alone does not activate these services. Cloudflare image generation still requires the Worker setup below.

### Cloudflare Worker transport

Firebase Hosting serves the static app; it does not run Vite's local `/api` middleware. Without a production gateway URL, its catch-all rewrite returns `index.html` for AI requests. Deploy the Worker before deploying Hosting.

Automated setup from `frontend/`:

If the API token cannot publish Workers, use Cloudflare account login instead:

```sh
npm run cloudflare:login
npm run deploy:gateway:oauth
npm run deploy:hosting
```

Approve Wrangler in your browser during the login command. OAuth credentials are read in memory by the deployment helper and are never printed or bundled. The helper saves the public image gateway URL and keeps Gemini on Firebase AI Logic by default.

For a token with Worker deployment access:

```sh
npm run deploy:gateway
npm run deploy:hosting
```

The gateway command reads the existing private `.env`, bundles and uploads the Worker, binds Workers AI, sets Gemini as a Worker secret, and configures the Firebase project origins. It saves only the public Worker URL to the ignored `.env.production.local`. The Cloudflare token must allow Workers Scripts Edit for the account matching `accountId`. If subdomain discovery is denied, set `CLOUDFLARE_WORKERS_SUBDOMAIN` to the account label before `.workers.dev`. The Hosting command checks the production URL before building and deploying.

Manual configuration is also supported:

The frontend calls a Cloudflare Worker at `VITE_AI_GATEWAY_URL`. The Worker lives in `worker/index.js` and uses a Workers AI binding for `@cf/black-forest-labs/flux-1-schnell` image generation. It calls Gemini's generateContent API with the `GEMINI_API_KEY` secret for chat and structured cube interpretation.

1. In `wrangler.jsonc`, replace `YOUR_FIREBASE_PROJECT` in `ALLOWED_ORIGINS` and `REPLACE_WITH_FIREBASE_WEB_API_KEY` with this app's Firebase project values. The public Firebase key is used only by the Worker to verify Firebase ID tokens.
2. From this directory, set the Gemini key as a Worker secret and deploy:

```sh
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

3. Add the deployed Worker URL to the production environment as `VITE_AI_GATEWAY_URL`, then rebuild and deploy the frontend.

The Worker verifies Firebase sign-in before accepting AI requests and uses a Cloudflare AI binding in production, so it does not need the Cloudflare API token from `.env`. That token and `accountId` are only used by the Vite development proxy. Workers AI and Gemini usage can incur charges and are subject to each provider's account limits.

The Gemini default is `gemini-3.5-flash-lite`; change `GEMINI_MODEL` in `wrangler.jsonc` if the model available to your API key differs. The image model is `@cf/black-forest-labs/flux-1-schnell`. The gateway restricts browser calls to the configured Firebase Hosting origins, validates request sizes, and caps prompt lengths.

## Firebase

Enable Email/Password in Firebase Authentication, create Firestore, and deploy `firestore.rules`. User artwork is stored under `users/{userId}/artworks/{artworkId}`. The app compresses images to JPEG before writing Base64 data URLs and rejects saves that approach Firestore's 1 MiB document limit. Firebase Storage is not used.

For production Firestore protection, deploy the included rules. Set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` if using Firebase App Check; local development enables Firebase's debug token mode and prints a token that must be allow-listed in Firebase Console before protected services accept it.

```sh
firebase deploy --only firestore:rules,hosting
```

## Features

- Cube Arcade page with three daily UTC scrambles, a local timer, solved-face progress, optional move-retracing hints, and personal bests saved on this device. Assisted runs do not enter personal bests. A playable pattern shelf can send any edited pattern to the studio. Arcade requires no authentication or AI requests.

- Real 27-cubie Three.js Rubik's Cube. Drag to orbit, click a visible face to turn it, or use face controls. Shuffle, reset, undo, redo, and move history work on the cube state.
- Independent cube analysis and deterministic world mapping in `src/analysis` and `src/mapping`.
- Three.js environment responds to cube palette, geometry density, lighting, motion, and structure without an API request per turn.
- Firebase-authenticated Gemini chat page with multi-turn context grounded in the current cube measurements.
- Cloudflare image generation with compressed downloads and Firestore saves. When generation fails, a fallback is labeled as a local study render.
- Personal Firestore gallery with view, download, and delete actions.
- Three playable original cube stories. Each chapter applies real face moves and can be undone.
- Email registration, login, logout, password reset, and guest access to the studio.
- Experimental camera preview with manual color correction for 54 stickers. Automatic color recognition is not claimed.
- English/Arabic direction toggle with Arabic copy for the landing page, gallery, chat, stories, and scanner.

## Project structure

The scanner supports manual colors or six camera/uploaded face images with experimental color sampling and manual correction. After all colors are confirmed, it validates the cube and computes a solution before offering three actions: generate a Cloudflare teaching illustration, send the photos and verified moves to Gemini chat, or open the simulator. Cloudflare FLUX receives the verified state and moves as a text prompt; it does not edit the uploaded photo. Generated illustrations are visual companions, while the computed moves remain the exact solution.

The simulator supports previous/next steps, adjustable playback speed, inverse face buttons, keyboard face moves when the cube has focus, camera reset, orbit and touch controls. The studio contains one cube. Below 900px the navigation collapses into a hamburger menu with an expanded state and Escape dismissal.

Start with `src/App.jsx`: it connects application state, navigation, and page callbacks. Page markup and rendering details live in separate modules:

```text
src/
  App.jsx                     Application state and page composition
  pages/                      Home, studio, and gallery pages
  components/
    layout/                   Header, footer, and account badge
    ArtworkDialog.jsx         Artwork preview and save actions
    CubeView.jsx              React controls for the interactive cube
    ScanPage.jsx              Camera capture and sticker correction
    SimulatorPage.jsx         Solution playback controls
  cube/
    state.js                  Cubies, sticker colors, and face rotations
    createCubeScene.js        Three.js rendering, input, animation, and cleanup
    solver.js                 State validation and Worker interface
    solver.worker.js          Runs and verifies solutions off the UI thread
    solverEngine.js           Vendored cubejs solver; see its license
  analysis/                   Measurements derived from cube state
  mapping/                    Converts measurements into visual parameters
  ai/                         Chat UI, prompts, Firebase AI Logic, and API calls
  arcade/                     Daily challenges, patterns, timer, and local records
  stories/                    Playable stories and chapter data
  content/siteCopy.jsx        Shared Arabic and English page text
  utils/artworkImages.js      Local study rendering and image compression
  firebase/                   Firebase SDK initialization
  services/                   Authentication and artwork persistence
  server/                     Development proxy and server-side Gemini calls
worker/                       Production Cloudflare AI gateway
scripts/                      Deployment and production configuration checks
```

## Code formatting

JavaScript, JSX, CSS, and deployment configuration use Prettier with two-space indentation and a 100-character line target. Each state variable has its own declaration. Keep components focused on their page or UI responsibility; keep cube calculations, rendering, and service calls in their respective modules.

```sh
npm run format
npm run format:check
npm run lint
```

The formatter excludes local environment files, build output, installed dependencies, and the vendored upstream solver. The solver's license is retained in `src/cube/cubejs-LICENSE.txt`.

Build the Firebase-hosted frontend with `npm run build`. The Firebase Hosting config serves Vite's `dist` output.
