# Prehistoric World Explorer

An interactive, scientifically grounded 3D natural-history application combining a prehistoric ecosystem explorer, a virtual natural-history museum rotunda, an ICS-aligned geological time machine, a 3D comparative anatomy inspector, and an educational paleontology research laboratory.

Runs **100% locally offline-first** out of the box with zero paid API keys, zero required backend services, and zero external network asset dependencies.

---

## Table of Contents

1. [Project Overview & Design Philosophy](#1-project-overview--design-philosophy)
2. [Core Interactive Modules](#2-core-interactive-modules)
3. [Scientific Integrity & Evidence Standards](#3-scientific-integrity--evidence-standards)
4. [Tech Stack](#4-tech-stack)
5. [Folder Structure & Architecture](#5-folder-structure--architecture)
6. [Local Setup & Running on Windows (VS Code)](#6-local-setup--running-on-windows-vs-code)
7. [Available NPM Scripts](#7-available-npm-scripts)
8. [Environment Variables & Secrets Policy](#8-environment-variables--secrets-policy)
9. [Backend Readiness: Auth, Database & Storage Adapters](#9-backend-readiness-auth-database--storage-adapters)
10. [3D Asset Pipeline, Custom GLB Loading & Procedural Fallbacks](#10-3d-asset-pipeline-custom-glb-loading--procedural-fallbacks)
11. [Extending Content (Species, Periods, Biomes, Fossils)](#11-extending-content-species-periods-biomes-fossils)
12. [Accessibility, Audio & Performance](#12-accessibility-audio--performance)
13. [Security Hardening](#13-security-hardening)
14. [Testing & Quality Verification](#14-testing--quality-verification)
15. [Deployment (Vercel & Netlify)](#15-deployment-vercel--netlify)
16. [Troubleshooting & Known Limitations](#16-troubleshooting--known-limitations)

---

## 1. Project Overview & Design Philosophy

Prehistoric World Explorer bridges museum exhibition rigor with real-time WebGL exploration:

- **Zero-backend startup**: Clone, install, and run `npm run dev` immediately. Local preferences persist in `localStorage` and specimen collections/excavation progress persist in IndexedDB.
- **No fabricated certainty**: Every species dossier separates direct fossil osteology and ichnology from biomechanical approximations and interpretive soft-tissue coloration.
- **Multi-biome WebGL staging**: Explore six distinct 3D prehistoric landscapes—including an underwater Devonian/Mesozoic marine environment—plus a central natural-history museum rotunda and an interactive turntable specimen inspector.

---

## 2. Core Interactive Modules

- **3D Prehistoric World (`World`)**: Switch between six ecosystems (Cambrian Shelf & Devonian Reef, Carboniferous Coal Swamp, Permian Arid Basin, Jurassic Conifer Floodplain, Cretaceous Coastal Forest, and Pleistocene Steppe). Supports **Orbit** drag/zoom, **Walk / Swim (`W A S D` / Arrows + Space)**, mobile touch directional pad, clickable wildlife inspection, collapsible control dock (`H`), and optional synthesized Web Audio ambient soundscapes.
- **Virtual Natural History Museum (`Museum`)**: A 3D limestone-and-oak rotunda featuring a central mounted *Tyrannosaurus rex* skeleton and five interactive gallery plinths (*Dawn of Complex Life*, *Paleozoic Seas & Forests*, *Age of Dinosaurs*, *Mesozoic Oceans & Skies*, *Cenozoic Mammals & Ice Age*), paired with Earth science mechanisms and an interactive Phanerozoic biodiversity & mass-extinction chart.
- **Geological Time Machine & Paleogeography (`Timeline`)**: 15 International Commission on Stratigraphy (ICS) divisions from Hadean (4,567 Ma) to Quaternary (0 Ma) with **Readable Intervals** vs. **True Proportional Scale** toggle, subordinate epochs, interactive continental drift maps with zoom/pan/modern overlay comparison, and regional fossil basin markers.
- **3D Specimen Inspector & Species Atlas (`Species`)**: Interactive 3D viewer for 17 prehistoric organisms spanning all major clades (theropods, sauropods, ornithischians, marine reptiles, pterosaurs, prehistoric mammals, early synapsids, amphibians, armored fish, Cambrian arthropods, and early avians). Features **Surface**, **Skeletal**, and **Exploded Anatomy** modes, camera angle presets, three lighting moods, projected anatomical hotspots with evidence tiers, local `.glb`/`.gltf` model inspection, a side-by-side 3-species comparison matrix, and a multi-filter atlas.
- **Paleontology Laboratory (`Laboratory`)**: Layer-by-layer **Simulated Educational Excavation** across three formations (Hell Creek, Morrison, Cleveland Shale), a filterable **3D Fossil Archive**, an interactive **Stratigraphic Column**, and a locally persisted **Field Notebook**.
- **Global Search (`Search`)**: Unified search across species, fossils, geological periods, ecosystems, museum wings, and Earth science concepts.

---

## 3. Scientific Integrity & Evidence Standards

- Geochronological ages align with the **International Commission on Stratigraphy (ICS 2023)** chart.
- All anatomical hotspots carry an explicit `EvidenceTier`:
  - **Direct Fossil Evidence** (bones, teeth, trace trackways, skin/feather impressions)
  - **Strong Scientific Inference** (joint mobility, bite biomechanics, phylogenetic bracketing)
  - **Approximate Estimate** (body mass and length ranges reflecting specimen variance)
  - **Interpretive Reconstruction** (camouflage/display pigmentation where melanosomes are absent, behavioral posture)
- Ambient environmental audio is procedural wind, water, and room resonance—no speculative animal vocalizations are presented as factual recordings.
- Excavation grids and paleogeographic maps are explicitly labeled as simplified educational simulations and regional basin approximations rather than real-world GPS field coordinates.

---

## 4. Tech Stack

- **Framework**: React 19 + TypeScript 7 (Vite 8)
- **3D Engine**: Three.js (`GLTFLoader`, `DRACOLoader`, `OrbitControls`, `RoomEnvironment`)
- **State Management**: Zustand 5
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Validation**: Zod 4 (preferences & IndexedDB schema validation)
- **Icons**: Lucide React
- **Testing**: Vitest 5 + React Testing Library + jsdom

---

## 5. Folder Structure & Architecture

```text
├── public/
│   └── assets/                  # Optional drop-in location for external .glb models & textures
├── src/
│   ├── app/config/appConfig.ts  # Public runtime config & quality presets
│   ├── components/
│   │   ├── navigation/          # TopBar, SiteFooter
│   │   ├── overlays/            # GlobalSearchModal, SettingsModal, HelpAboutModal, AccountStatusModal
│   │   └── ui/                  # ErrorBoundary, ScientificMetadata
│   ├── data/                    # Pure domain data (timescale, species, fossils, biomes, museum, refs)
│   ├── features/                # Section views (world, museum, timeline, species, laboratory)
│   ├── scene/
│   │   ├── animals/             # Multi-part procedural creatures, skeletons & gait animation
│   │   ├── core/                # Renderer, procedural PBR textures, GLTF pipeline, stage controller
│   │   ├── environments/        # 6-biome world builder & Grand Rotunda museum builder
│   │   └── inspection/          # 3D specimen & fossil turntable viewer
│   ├── services/
│   │   ├── auth/                # AuthProvider interface + offline guest adapter
│   │   ├── audio/               # Web Audio procedural soundscape synthesizer
│   │   ├── repositories/        # ContentRepository & UserRepository (Zod-validated persistence)
│   │   └── storage/             # IndexedDB wrapper + StorageProvider + URL/file validators
│   ├── stores/                  # Zustand global explorer store
│   └── types/                   # Strict TypeScript interfaces across all domains
└── tests/                       # Vitest unit & component tests
```

---

## 6. Local Setup & Running on Windows (VS Code)

1. **Prerequisites**:
   - Install **Node.js 20 LTS or newer** (includes `npm`).
   - Install **Git** and **Visual Studio Code**.
2. **Clone & Open**:
   ```powershell
   git clone <your-repository-url>
   cd prehistoric-world-explorer
   code .
   ```
3. **Install Dependencies**:
   ```powershell
   npm install
   ```
4. **Start Development Server**:
   ```powershell
   npm run dev
   ```
5. **Open in Browser**:
   Navigate to `http://localhost:3000`. No `.env` file or API keys are required.

---

## 7. Available NPM Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Starts Vite development server on port `3000` |
| `npm run build` | Builds optimized production bundle into `dist/` |
| `npm run preview` | Serves the production build locally on port `3000` |
| `npm run typecheck` | Runs strict TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Alias for `tsc --noEmit` static verification |
| `npm run test` | Runs Vitest unit and component test suite |

---

## 8. Environment Variables & Secrets Policy

See `.env.example`. All runtime client variables use the `VITE_PUBLIC_*` prefix and default to safe offline-first local values:

- `VITE_PUBLIC_BACKEND_PROVIDER`: `local` (default) | `supabase` | `firebase`
- `VITE_PUBLIC_STORAGE_PROVIDER`: `local` (default) | `s3-cdn` | `supabase-storage`
- `VITE_PUBLIC_AUTH_ENABLED`: `false` (default) | `true`
- `VITE_PUBLIC_SUPABASE_URL` / `VITE_PUBLIC_SUPABASE_ANON_KEY`: Optional public client keys
- `VITE_PUBLIC_ASSET_CDN_URL`: Optional HTTPS base URL for external `.glb` assets

**Security rule**: Never prefix database connection strings, private API keys, or service-role secrets with `VITE_`. Store private secrets exclusively on server-side infrastructure or cloud deployment secret managers.

---

## 9. Backend Readiness: Auth, Database & Storage Adapters

All UI modules read through clean adapter interfaces in `src/services/` rather than talking to `localStorage` or external SDKs directly:

- **Auth (`src/services/auth/authProvider.ts`)**: Exposes `AuthProvider`. Currently runs `LocalVisitorAuthProvider` (anonymous on-device guest profile, clearly labeled as not server-authenticated). Swap in a Supabase/Firebase Auth implementation behind this interface when enabling user accounts.
- **User Persistence (`src/services/repositories/userRepository.ts`)**: Stores preferences in `localStorage` and field notebooks/excavations in IndexedDB with schema versioning and Zod validation. Add a cloud sync provider (e.g., Supabase Postgres / Firestore) alongside local fallback.
- **Asset Storage (`src/services/storage/storageProvider.ts`)**: Resolves procedural or HTTPS/relative `.glb` asset descriptors and validates local file uploads.

---

## 10. 3D Asset Pipeline, Custom GLB Loading & Procedural Fallbacks

Out of the box, every animal and fossil renders using anatomically proportioned multi-part procedural `THREE.Group` models and osteological skeletal mounts in `src/scene/animals/proceduralCreatures.ts`, paired with procedurally generated PBR textures (`src/scene/core/proceduralTextures.ts`). This ensures **zero 404 network errors** and immediate offline usability.

To inspect or attach external GLTF/GLB models:

1. **In-Browser Quick Inspection**: Open the **Species** view and click **Load Local .GLB** to inspect any `.glb` or `.gltf` file from your computer (client-side validated up to 25 MB; never uploaded to a server).
2. **Bundled Project Models**: Place CC0 / properly licensed `.glb` files in `public/assets/models/` (for example `public/assets/models/tyrannosaurus.glb`) and set `glbModelUrl: '/assets/models/tyrannosaurus.glb'` on the matching species in `src/data/species/speciesDatabase.ts`. `loadSpecimenAsset()` in `src/scene/core/modelPipeline.ts` uses `GLTFLoader` + `DRACOLoader` automatically and falls back cleanly to procedural geometry if an external file fails to load.

Recommended sources for open-licensed paleontology scans & models: **Smithsonian 3D Digitization (CC0)**, **MorphoSource (verify per-specimen license)**, **Sketchfab Creative Commons**, and **Poly Haven (CC0 HDRIs/textures)**. Always verify license attribution requirements before redistributing third-party files.

---

## 11. Extending Content (Species, Periods, Biomes, Fossils)

- **Add a Species**: Append a `PrehistoricSpecies` entry to `src/data/species/speciesDatabase.ts` with taxonomy, measurement ranges, anatomical hotspots, evidence tiers, and reference IDs.
- **Add a Fossil**: Add a `FossilSpecimen` record in `src/data/fossils/fossilDatabase.ts`.
- **Add an Ecosystem Biome**: Add a `PrehistoricEnvironment` entry in `src/data/environments/environmentDatabase.ts` and customize its terrain/flora builder in `src/scene/environments/worldBuilder.ts`.
- **Add Scientific Sources**: Register peer-reviewed citations or institutional URLs in `src/data/references/sources.ts` and link via `referenceIds`.

---

## 12. Accessibility, Audio & Performance

- **Accessible Non-3D Mode & Reduced Motion**: Available in **Settings & Audio** (and auto-respects `prefers-reduced-motion`). Replaces WebGL scenes with structured scientific schematics and species cards.
- **WebGL Fallback & Context Recovery**: Automatically detects WebGL unavailability or context loss and renders a graceful non-3D fallback with retry support.
- **Adaptive Quality**: `High`, `Balanced`, and `Low / Battery Saver` presets adjust pixel ratio, shadows, vegetation density, and antialiasing. Software WebGL renderers automatically throttle to prevent browser stalls.

---

## 13. Security Hardening

- Strict Zod runtime validation for persisted preferences and IndexedDB records.
- Safe URL sanitization (`isSafeAssetUrl`) allowing only HTTPS, relative `/assets/` paths, or local `blob:` URLs; blocks `javascript:` / unsafe schemes.
- Extension and file-size checks on local `.glb`/`.gltf` inspection.
- Production `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` configured in `vercel.json` and `netlify.toml`.
- Zero usage of `dangerouslySetInnerHTML`, `eval`, or `window.alert`.

---

## 14. Testing & Quality Verification

```bash
npm run typecheck
npm run test
npm run build
```

Test suites in `tests/` cover scientific dataset invariants, timescale consistency, filtering logic, URL/file validation, corrupted local storage recovery, and interactive UI component behavior.

---

## 15. Deployment (Vercel & Netlify)

- **Vercel**: Connect your GitHub repository directly. `vercel.json` automatically configures Vite builds, SPA route rewrites, immutable asset caching, and security headers.
- **Netlify**: Connect your repository or run `netlify deploy --prod`. `netlify.toml` handles `npm run build`, `dist/` publishing, SPA redirects, and headers.

---

## 16. Troubleshooting & Known Limitations

- **Blank or slow 3D viewport on older laptops**: Open **Settings & Audio** and select **Low / Battery Saver** quality, or enable **Accessible Non-3D Mode**.
- **Web Audio muted on startup**: Audio intentionally starts muted to respect browser autoplay policies; click **Audio Off** in the World control dock or enable it in **Settings & Audio**.
- **Procedural default anatomy**: Default 3D organisms are stylized anatomical procedural reconstructions rather than photogrammetric museum scans unless you load or attach `.glb` meshes via `glbModelUrl` or the local `.GLB` loader.
