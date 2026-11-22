# Documentation Website (`docs`)

## Overview
The `docs` subsystem contains the source code, layouts, stylesheets, and automation scripts for the Watch Later Button official documentation and marketing website, hosted at `https://watchlater.alxple.com/`. It is built with Jekyll and Tailwind CSS, featuring product overview pages, release notes, store links, legal documentation (privacy policy and impressum), and a real-time interactive browser extension simulator.

## Subdirectories & Boundaries
- [Documentation & Interactive Demo Scripts (`docs/scripts`)](./scripts/README.md): Asset generators, Chrome extension API mock harnesses (`popup-demo-adapter.js`), and interactive demo controllers (`popup-demo-host.js`).

## System Architecture & Data Flow
- **Static Site Engine**: Built using Jekyll with layouts (`_layouts/`), reusable partials (`_includes/`), and configuration (`_config.yml`).
- **Styling Pipeline**: Compiled via Tailwind CSS (`assets/css/tailwind-input.css` to `assets/css/tailwind.css`).
- **Data Schemas (`docs/_data/`)**:
  - `extension.json`: Synchronized version number generated from `src/manifest.base.json`.
  - `stores.yml`: Central configuration of official web store links, repository URLs, and donation targets.
  - `navigation.yml`: Structured navigation links for header anchors (`home_anchors`), page routes (`pages`), and footer items (`footer`).
  - `store_rating.json`: Chrome Web Store review count and average rating value.
  - `ui_icons.json`: Compiled inline SVG icon assets.
- **Interactive Popup Demonstration**: Built from `src/popup/` into `docs/assets/popup-demo/`, running inside an isolated iframe connected to the parent landing page via secure `postMessage` protocol.

## Invariants
- **Source Alignment**: Extension version number and popup demo assets must synchronize directly from `src/` prior to site build.
- **Privacy-First Metrics**: The documentation site loads zero third-party tracking scripts; aggregate traffic is measured via a self-hosted, privacy-first Umami Analytics instance (`https://umami.alxple.com/`) with zero data sharing.
- **Deterministic Offline Builds**: Static site compilation succeeds without network access, using fallback data if store rating queries are skipped.

## Verification
- Run: `npm run test:docs` (executed from repository root) or `npm run build` (inside `docs/`)
