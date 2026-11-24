# Documentation Website (`docs`)

## Overview
The `docs` subsystem contains the source code, layouts, stylesheets, and automation scripts for the Watch Later Button official documentation and marketing website, hosted at `https://watchlater.alxple.com/`. It is built with Jekyll and Tailwind CSS, featuring product overview pages, release notes, store links, legal documentation (privacy policy and impressum), and a real-time interactive browser extension simulator.

## Interface
- **Child Contract**: [Documentation & Interactive Demo Scripts (`docs/scripts`)](./scripts/README.md) — Asset generators, Chrome extension API mock harnesses (`popup-demo-adapter.js`), and interactive demo controllers (`popup-demo-host.js`).
- **Build & Site Configuration**:
  - `package.json` (`watch-later-docs`): Defines asset and site build scripts (`build:assets`, `build:demo`, `build:icons`, `build:tailwind`, `build`, `build:seo`, `serve:dev`, `rating:update`, `rating:check`).
  - `tailwind.config.js`: Configures Tailwind CSS `content` globs (`./_layouts/**/*.html`, `./_includes/**/*.html`, `./_posts/**/*.md`, `./*.md`, `./*.html`), `darkMode` (`["class", '[data-theme="dark"]']`), `safelist` (`["rotate-180"]`), and CSS custom property theme tokens (`--wl-*`).
  - `_config.yml`: Configures Jekyll site metadata (`url: "https://watchlater.alxple.com"`, `lang: en`, `google_tag_manager_id`), plugins (`jekyll-seo-tag`, `jekyll-sitemap`, `jekyll-feed`), post permalink (`/updates/:year/:month/:day/:title/`), and build `exclude` patterns (including `scripts`, `tailwind.config.js`, `package.json`, `README.md`).
  - `_config_dev.yml`: Overrides `url` to `"http://0.0.0.0:4000"` for local `serve:dev`.

## System Architecture & Data Flow
- **Static Site Engine**: Built using Jekyll with layouts (`_layouts/`), reusable partials (`_includes/`), and configuration (`_config.yml`).
- **Styling Pipeline**: Compiled via Tailwind CSS (`assets/css/tailwind-input.css` to `assets/css/tailwind.css` via `npm run build:tailwind`).
- **Data Schemas (`docs/_data/`)**:
  - `extension.json`: Synchronized version number generated from `src/manifest.base.json`.
  - `stores.yml`: Central configuration of official web store links, repository URLs, and donation targets.
  - `navigation.yml`: Structured navigation links for header anchors (`home_anchors`), page routes (`pages`), and footer items (`footer`).
  - `store_rating.json`: Chrome Web Store review count and average rating value.
  - `ui_icons.json`: Compiled inline SVG icon assets.
- **Interactive Popup Demonstration**: Built from `src/popup/` into `docs/assets/popup-demo/`, running inside an isolated iframe connected to the parent landing page via `postMessage` protocol (`wl-popup-demo`).

## Invariants
- **Source Alignment**: Extension version number (`docs/_data/extension.json`) and popup demo assets (`docs/assets/popup-demo/`) synchronize directly from `src/` via `npm run build:assets` prior to Jekyll site build.
- **Dark Mode & Safelist Contract**: `tailwind.config.js` pairs class-based dark mode with `[data-theme="dark"]` and safelists `rotate-180` for inline script toggles.
- **Jekyll Build Exclusions**: `_config.yml` excludes build tooling and source configs (`scripts`, `tailwind.config.js`, `package.json`, `assets/css/tailwind-input.css`, `_config_dev.yml`, `README.md`) from the published static site.
- **Deterministic Offline Builds**: `npm run build` and `npm run build:assets` execute without network access; store rating network updates are isolated to `rating:update` / `build:seo`.

## Side Effects
- Compiles `docs/assets/css/tailwind.css` from `docs/assets/css/tailwind-input.css` (`build:tailwind`).
- Generates `docs/assets/popup-demo/` and `docs/_data/{extension,ui_icons,store_rating}.json` via `./scripts/README.md`.
- Generates static Jekyll site output (`bundle exec jekyll build`).

## Verification
- Run: `npm run test:docs` (from repository root), `npm --prefix docs run build:assets`, or `npm run build` (inside `docs/`)
