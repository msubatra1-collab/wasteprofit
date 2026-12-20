# WastePro AI — Implementation and Design Plan

## Product approach

Build the approved WastePro AI website in the initialized React/Express/tRPC/Drizzle project. Use React for the responsive single-page experience, Wouter-compatible navigation anchors, Framer Motion for restrained motion, Recharts for dashboard analytics, and a small Three.js canvas scene for the hero Earth and floating recoverable materials. Keep the scene progressive and performance-aware: use a compact generated sphere, a restrained star/particle field and a few low-poly material forms, with an accessible CSS fallback and reduced-motion handling. Do not claim a connected waste-classification model; uploaded images are previews and all predictions are transparently labelled demo estimates.

The profit engine is deterministic and inspectable. It applies category-specific reference value per kilogram and recovery yield to quantity and cleanliness, then calculates processing and zone/frequency-based transport costs, gross estimated revenue and net estimated profit. State all currency and reference assumptions in the UI. Keep the calculation in a shared module so the browser and server can agree; validation constrains quantity, purity, upload size/type, and form fields.

Persist prediction rows and contact inquiries through additive Drizzle tables and public tRPC procedures. Predictions include an ID, timestamp, waste category, quantity, purity, zone, frequency, valuation/cost components, profit and pathway. The dashboard and history use the same query; when managed DB access is temporarily unavailable, surface a clear persistence error and keep newly submitted results visible in the current session rather than silently claiming they were saved. Additive SQL migration only; do not drop/alter existing tables. Contact form validates on the client and stores the inquiry through its endpoint, with confirmation only on successful storage.

## Project structure

- `client/src/pages/Home.tsx`: application shell, page sections, prediction interaction, KPI/dashboard, history, recovery, about and contact.
- `client/src/components/`: focused presentational components for navigation, 3D hero scene, prediction form/results, charts and history.
- `client/src/lib/`: shared waste valuation logic, types/formatting and application query client helpers where needed.
- `client/src/index.css`: global dark green design tokens, responsive layout and motion/accessibility styles.
- `shared/`: validation schemas and common domain types shared by client/server.
- `drizzle/schema.ts`, `drizzle/*.sql`, `drizzle/meta/`: additive prediction/contact persistence schema and migration metadata.
- `server/db.ts`, `server/routers.ts`: database functions and typed public procedures for prediction CRUD reads/create and contact submission.
- `public/manus-routes.json`: route manifest synchronized with the page routes.

## Design

**Design Movement:** Eco-futurist editorial interface: a climate-tech operations console softened by botanical color and premium instrument-panel precision.

**Core Principles:** (1) Make the economic logic transparent. (2) Pair dense analytics with generous editorial whitespace. (3) Use green light as a signal, not decoration everywhere. (4) Keep every interaction clear, accessible, and responsive.

**Color Philosophy:** Deep forest and near-black establish focus and trust; mineral off-white supports readable data; acid-lime is the ownable accent for profit and action; muted sage and amber distinguish pathways and secondary states.

**Layout Paradigm:** Offset, asymmetrical editorial hero with a large left-aligned message and orbital Earth visual to the right; subsequent content flows as a data-led vertical story rather than a centered template grid. Dashboard metrics sit on a wide instrument panel; forms and results use a deliberate two-column desktop split that collapses cleanly on mobile.

**Signature Elements:** A fine orbital ring and tiny coordinate labels around the Earth; acid-lime profit indicators; translucent forest panels with hairline borders.

**Interaction Philosophy:** Actions provide immediate feedback and never imply a model or storage capability that is not connected. Hover depth remains subtle; inputs show their effect clearly; keyboard and touch controls are first-class.

**Animation:** Slow Earth rotation, drifting recyclable silhouettes and subtle star movement; short spring-like entrance transitions; counters animate only when values change; respect `prefers-reduced-motion` and avoid continuous high-cost animation on small/low-power devices.

**Typography System:** Use a crisp grotesk display face with compact tracking for headings, paired with a highly legible neutral sans for interface and numbers. Headings are sentence-case or deliberate uppercase; financial values use tabular numerals.

**Brand Essence:** A transparent waste-to-value decision platform for student innovators and circular-economy operators; pragmatic, optimistic, inventive.

**Brand Voice:** Confident, specific, and evidence-aware. Example: “See the value hiding in your next pickup.” “A clear estimate. A smarter recovery route.”

**Wordmark & Logo:** A custom inline circular-arrows mark enclosing a small seed/spark, paired with a compact WastePro wordmark; no generic default logo.

**Signature Brand Color:** Electric leaf green `#B7F34A`.

## Backend and data safety

The managed MySQL database is shared between development and production. Add only new tables, keep the existing starter user table untouched, and commit migration SQL and metadata. Prediction history is project-level demonstration data; do not expose private user information. Contact records contain user-provided personal details, so limit displayed/admin exposure and only confirm successful submission. No external AI key or model is assumed.
