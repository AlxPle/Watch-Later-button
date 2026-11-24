# Design Document: Jekyll Documentation & Landing Page Redesign (`docs/`)

*   **Author:** Alex Pletnov
*   **Status:** Proposed
*   **Date:** 2026-11-25

--------------------------------------------------------------------------------

## Overview

This project overhauls the design, visual hierarchy, and token architecture of the documentation and landing site for the Watch Later Button browser extension (`https://watchlater.alxple.com/`, located in `docs/`). 

While the site maintains an outstanding technical foundation—100/100 Lighthouse scores in Accessibility, Best Practices, SEO, and Agentic Browsing, paired with an LCP of 290 ms and CLS of 0.00—its visual identity reads as an unbranded, generic SaaS template. Rather than relying on static raster screenshots, the site's strongest asset is its live interactive extension demo, which is currently obscured behind triple defensive disclaimers in the third section. Furthermore, color values are fragmented across five disconnected reds, touch targets are undersized on mobile, and header height is excessive.

This design establishes a distinctive product-focused aesthetic, elevates the interactive demo as the primary visual anchor, standardizes design tokens in Tailwind CSS v3, and brings touch targets into compliance with Web Interface Guidelines without compromising performance or accessibility baselines.

## The Problem

1. **Missing Visual Anchor & Brand Signifier**: The brand in the header is a plain unstyled text link without an icon or mark. The hero section is cluttered with competing elements (version badge, two CTAs, three store pills, trust statement) but lacks a clear focal point.
2. **Submerged Interactive Demo**: The strongest interactive feature—a live iframe embedding the actual extension popup—is placed after the feature comparison block and burdened with three self-deprecating disclaimers ("Demo only", "Local simulation", "Settings reset on reload... preview controls only") and placeholder mock data.
3. **Template Monotony & Generic SaaS Tells**: The page exhibits template artifacts: single-word colored emphasis in the H1, ALL-CAPS eyebrow tags repeated across five sections, uniform SaaS card grids with identical 1px borders, and emoji icons (`✕`, `✓`, `⚠️`, `⚡`) used in place of SVG vectors.
4. **Token Fragmentation & Code Hygiene**: Five disparate red hex values (`#ff0033`, `#e6002e`, `#cc0029`, `#c20029`, `#ff7085`) are hardcoded across CSS and markup. Duplicate focus-ring utility strings appear dozens of times. Arbitrary transition declarations (`transition: all`) violate animation guidelines.
5. **Mobile Ergonomics**: On mobile devices (≤485 px), the fixed header occupies 110 px (~14% of screen height) across two lines. Interactive touch targets for the theme toggle (36×36 px) and store pills (26 px height) fall significantly short of the 44×44 px minimum guideline.

## Goals

*   **Establish Brand Identity & Visual Hierarchy**: Introduce a dedicated SVG brand mark in the header, clean up hero visual noise (pill soup), and rely on the live interactive demo as the primary product showcase—achieving crisp identity without raster image overhead and preserving LCP (<300 ms) and CLS (0.00).
*   **Elevate Interactive Demo**: Reposition the live extension demo directly below the hero section; replace defensive disclaimer clutter with concise, confident interface guidance and realistic mock video metadata.
*   **Consolidate Token Architecture**: Unify all red accent variations into a single semantic `--wl-accent` palette in Tailwind CSS v3. Create centralized reusable classes for focus indicators (`.focus-ring`) and explicit transitions (`transition-colors`, `transition-transform`).
*   **Resolve Touch Ergonomics & Viewport Heights**: Enforce minimum 44×44 px touch targets on all interactive controls (theme switch, store badges, navigation items). Streamline the mobile navigation header to ≤72 px.
*   **Preserve 100/100 Quality Baselines**: Guarantee 100/100 Lighthouse scores across Accessibility, Best Practices, SEO, and Performance, maintaining zero console errors and full keyboard navigability.

## Non-Goals

*   **Static Raster Screenshots**: Adding static PNG/WebP product screenshots is explicitly out of scope. The live interactive iframe demo serves as the sole, authentic visual representation of the product UI, avoiding image payload and layout shift risks.
*   **Tailwind CSS v4 Migration**: The build will remain on Tailwind CSS v3.4.17. Migrating to v4 CSS-first `@theme` syntax introduces build pipeline churn with zero end-user performance gain.
*   **Heavy JavaScript Animation Libraries**: No external motion libraries (e.g., GSAP, Framer Motion) will be introduced. Orchestrated motion will use lightweight, hardware-accelerated CSS transitions respecting `prefers-reduced-motion`.
*   **SEO & JSON-LD Restructuring**: The existing structured metadata in `custom-head.html` (Organization, Person, SoftwareApplication, FAQPage, BreadcrumbList) will remain intact.
*   **Popup Demo Protocol Modification**: The postMessage protocol and host bridge logic in `popup.html` and `host.js` will not be altered, except for repositioning container elements and refining surrounding descriptive copy.
*   **Removal of Legitimate Numbered Steps**: Numbered sequence badges (1, 2, 3) in the chronological "How it works" comparison section are structurally appropriate and will be retained.

## Open Questions

*   **Question 1 (Mobile Navigation Density)**: Does reducing the mobile header height from 110 px to ≤72 px require collapsing secondary navigation links into a dropdown/popover, or can a horizontal single-line scroll/pill container fit without overflowing on 320 px devices?
*   **Question 2 (Font Weight Pruning vs. Aliasing)**: Pruning Inter from 5 weights (400, 500, 600, 700, 800) to 3 (400, 600, 800) saves ~50 KB (~40% of font payload). Does eliminating 500 (`font-medium`) and 700 (`font-bold`) risk browser faux-bolding across markdown posts, or should CSS `font-weight` aliases map 500→600 and 700→800?

## Critical User Journeys (CUJs)

### CUJ 1: New Visitor Evaluating the Extension
*   **Given**: A user arrives at `https://watchlater.alxple.com/` from the Chrome Web Store or an external link on a desktop browser.
*   **When**: The user loads the page and scrolls past the hero section.
*   **Then**: The user immediately sees clear product identity with an authentic SVG brand mark, interacts directly with the live popup demo (toggling settings, viewing active list items) without apology notices, and clicks a primary CTA button compliant with focus rings and 44 px target dimensions.

### CUJ 2: Mobile Visitor on Small Device (360 px Viewport)
*   **Given**: A mobile user arrives on a 360 px viewport device.
*   **When**: The page renders and the user toggles dark mode, browses navigation anchors, and taps store links.
*   **Then**: The fixed header consumes no more than 72 px of vertical space, touch targets for the theme toggle and store links meet or exceed 44×44 px without misclicks, and content flows without horizontal overflow.

### CUJ 3: Existing User Reading Release Updates
*   **Given**: A returning user navigates to `/updates` to inspect extension release notes.
*   **When**: The user reads release logs across light and dark themes.
*   **Then**: The typographic hierarchy adheres to unified headline/body token scales, date formats are clear, brand marks carry `translate="no"`, and color contrast meets or exceeds WCAG AA (≥4.5:1) using the consolidated `--wl-accent` tokens.

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

### 1. Architectural Overview & Component Structure

The site is built with Jekyll statically generating HTML from layouts (`docs/_layouts/`) and partials (`docs/_includes/`), styled via Tailwind CSS v3.4.17 (`docs/tailwind.config.js`, input at `docs/assets/css/tailwind-input.css`).

The redesign modifies five architectural layers without altering the build toolchain or adding runtime dependencies:

```text
+-----------------------------------------------------------------------------+
|                          Jekyll Layout Pipeline                             |
|                                                                             |
|  [ head.html + custom-head.html ] -> meta theme-color, preload Inter-800    |
|                                                                             |
|  [ top-nav.html ]                 -> SVG Brand Mark + <=72px Mobile Header  |
|                                      Touch targets >= 44x44px               |
|                                                                             |
|  [ home.html ]                    -> 1. Hero (Pill soup cleanup, H1 fix)    |
|                                      2. Interactive Demo (Lifted from #3)   |
|                                      3. How It Works (Steps 1, 2, 3)        |
|                                      4. Features (De-templatized layout)    |
|                                      5. Metrics (Icon fix: people/group)    |
|                                      6. Community + FAQ                     |
|                                                                             |
|  [ tailwind-input.css ]           -> Unified --wl-accent, .focus-ring,      |
|                                      typography scale (.headline-lg, etc.)  |
|                                                                             |
|  [ ui_icons.json ]                -> Added SVG symbols: close, warning,     |
|                                      group/people (replacing emojis)        |
+-----------------------------------------------------------------------------+
```

### 2. Layout & Information Flow Changes

#### 2.1. Section Ordering in `docs/_layouts/home.html`
*   **Current sequence**: Hero (`#hero`) -> Speed Comparison (`#how-it-works`) -> Interactive Demo (`#demo`) -> Features (`#features`) -> Metrics -> Community -> FAQ.
*   **New sequence**:
    1. **Hero (`#hero`)**: High-impact value proposition. The colored single-word highlight is removed in favor of a strong, confident display weight. Pill soup is pruned (secondary store links grouped or de-emphasized).
    2. **Interactive Demo (`#demo`)**: Positioned directly below Hero. The container is introduced by clean section messaging. Defensive warning badges ("Demo only", "Settings reset...") are replaced with a single functional description. Video mock metadata uses clean, realistic titles.
    3. **How It Works (`#how-it-works`)**: Preserves the step sequence (1, 2, 3) illustrating YouTube native friction vs. extension single-click action.
    4. **Features (`#features`)**: Replaces the uniform 6-card SaaS grid with an asymmetrical 2-column feature breakdown to break template monotony.
    5. **Social Proof & Metrics**: The user count metric replaces `accessibility-new` with a proper `group` / `people` SVG vector.
    6. **FAQ & Community**: Preserves accessible `details/summary` disclosure elements with explicit property transitions.

#### 2.2. Header & Mobile Navigation in `docs/_includes/top-nav.html`
*   **Brand Mark**: Adds an inline SVG mark (stylized play/clock badge) to the left of the brand title; wraps the title in `translate="no"`.
*   **Mobile Geometry Optimization**:
    *   Currently: Two stacked rows resulting in a 110 px header (`pt-28` body offset, `scroll-padding-top: 8rem`).
    *   Target: Single compact row on mobile with horizontal overflow or simplified 4-link flex row targeting `h-14` to `h-16` (≤64–72 px total height).
    *   Body padding and `scroll-padding-top` reduced in tandem to `pt-16` / `pt-20` and `5rem`, recovering ~40 px of visible viewport on mobile.
*   **Touch Targets**:
    *   Theme toggle button: Base dimensions set to `min-w-[44px] min-h-[44px] flex items-center justify-center` (icon visually remains 20×20 px via internal padding).
    *   Navigation anchors: Set minimum padding to ensure a 44 px target area on mobile viewports.

### 3. Design Token Architecture & CSS Layer

#### 3.1. Accent Color Unification
Replace the five disconnected red color values with a centralized token architecture in `tailwind-input.css` and `tailwind.config.js`:

*   **Light Theme**:
    *   `--wl-accent: #e6002e` (solid, high-contrast, WCAG AA compliant on white/light surfaces).
    *   `--wl-accent-hover: #cc0029`.
    *   `--wl-accent-subtle: rgba(230, 0, 46, 0.08)`.
*   **Dark Theme**:
    *   `--wl-accent: #ff3355` (vibrant, accessible contrast against `#0f0f0f` and dark surface containers).
    *   `--wl-accent-hover: #ff4d6d`.
    *   `--wl-accent-subtle: rgba(255, 51, 85, 0.15)`.
*   **Tailwind Binding**:
    *   `colors.primary`: `var(--wl-accent)` (deprecating raw `red-500`, `red-600`, `red-700` and eliminating raw hexes in `.btn-primary-yt`).

#### 3.2. Focus Ring & Transition Utilities
*   **Focus Ring Component**:
    ```css
    @layer components {
      .focus-ring {
        @apply focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background;
      }
    }
    ```
    Replaces dozens of scattered, inconsistent inline focus utility strings across layouts.
*   **Explicit Property Transitions**:
    *   Replace `transition: all 0.2s cubic-bezier(...)` in `.btn-primary-yt` with `transition-colors, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)`.
    *   Replace `transition: all 0.2s ease` in `details.faq-item` with `transition: border-color, background-color 0.2s ease`.

#### 3.3. Typography Scale
Standardize H1, H2, and H3 styling across `home.html`, `post.html`, and `page.html` by enforcing component classes:
*   `.display-lg`: `font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-tight` (Hero H1)
*   `.headline-lg`: `font-bold text-2xl sm:text-3xl md:text-4xl tracking-tight` (Section H2s)
*   `.title-lg`: `font-semibold text-xl sm:text-2xl` (Card & Subsection H3s)
*   `.body-lg`: `text-base sm:text-lg text-on-surface-variant leading-relaxed`

### 4. Vector Asset Integration (`ui_icons.json`)

Expand `docs/_data/ui_icons.json` with three missing vector definitions to eradicate inline unicode/emoji glyphs:
1.  `"close"`: Clean cross vector (replacing `✕` in the comparison table).
2.  `"warning"`: Standard warning triangle (replacing `⚠️` in note callouts).
3.  `"group"`: Two-person vector (replacing incorrect `accessibility-new` icon on the user metric badge).

### 5. Web Interface Guidelines Compliance

1.  **Theme Color Meta Tag**: Add `<meta name="theme-color">` to `docs/_includes/head.html` with light (`#ffffff`) and dark (`#0f0f0f`) media query definitions.
2.  **Date Formatting**: Replace hardcoded English month formatting in `updates.md` / `post.html` with ISO-compatible or localized Jekyll date structures.
3.  **Font Preload Refinement**: Update `custom-head.html` preload links to preload the weight 800 WOFF2 file (critical LCP display font) alongside 400, eliminating render latency for the hero heading.

--------------------------------------------------------------------------------

## Alternatives Considered

### Alternative A: Static WebP Screenshots in Primary Viewport

*   **Pros**: Provides an immediate visual representation of the browser extension popup without executing an iframe; avoids executing third-party script contexts.
*   **Cons**: Static images cannot demonstrate live extension interactions (button state changes, dark/light theme syncing with the parent page, real popup configuration toggles); introduces additional raster asset weight and image decoding overhead.
*   **Reason for Rejection**: `Rejected by author: static screenshots add raster asset weight and cannot demonstrate the live toggleable extension popup experience that already exists in the codebase via popup.html iframe.`

### Alternative B: Upgrading to Tailwind CSS v4

*   **Pros**: Modern CSS-first `@theme` syntax; eliminates `tailwind.config.js` in favor of native CSS tokens.
*   **Cons**: Tailwind v4 is a significant paradigm shift requiring updates to the PostCSS and Jekyll build pipelines; introduces regression risk across custom layout classes with zero user-facing performance or feature improvements.
*   **Reason for Rejection**: `Rejected by author: migrating to Tailwind v4 introduces build pipeline churn and configuration complexity without measurable performance or UX improvement.`

### Alternative C: Integrating a JavaScript Animation Library (e.g., GSAP or Motion)

*   **Pros**: Offers granular timeline choreography, advanced scroll-linked animation triggers, and complex exit transitions.
*   **Cons**: Increases bundle size, introduces main-thread execution overhead, and directly risks the pristine 290 ms LCP and 0.00 CLS performance metrics.
*   **Reason for Rejection**: `Rejected by author: introduces unnecessary JavaScript weight and bundle execution overhead; hardware-accelerated CSS transitions and transforms fully satisfy the motion requirements while protecting the 290 ms LCP.`

### Alternative D: Collapsing Mobile Navigation into a JavaScript Hamburger Modal

*   **Pros**: Completely hides secondary links on mobile devices, achieving an ultra-compact single-line 56 px header.
*   **Cons**: Hides key navigation links (Updates, FAQ, GitHub) behind an additional user click; requires writing and testing accessible JavaScript dialog/popover disclosure logic with focus trapping.
*   **Reason for Rejection**: `Rejected by author: hiding links behind a modal hamburger menu reduces discoverability for a 4-anchor documentation site; optimizing the flex-wrap row and padding achieves <=72 px header height with zero JavaScript dependency.`

--------------------------------------------------------------------------------

## Non-Functional Requirements

### Performance & Latency
*   **LCP Baseline**: Must remain under 500 ms (measured cold on desktop/mobile; current baseline 290 ms). Preloading the font weight 800 file ensures the H1 display heading paints without layout shift or font swap delay.
*   **CLS Baseline**: Must remain strictly 0.00. No dynamically sized containers or unsized external media.
*   **Asset Footprint**: Compiled CSS stylesheet must remain below 12 KB minified. Font assets must be capped below 100 KB total.

### Security & Privacy
*   **Client Isolation**: The popup demo iframe in `docs/popup.html` must remain hosted under the same origin without external network access. No external CDN dependencies, analytics trackers, or telemetry scripts are permitted.
*   **Content Security**: Static SVG icons in `_data/ui_icons.json` must contain clean vector paths without inline scripts or event handlers.

### Accessibility (a11y)
*   **Conformance Level**: Full WCAG 2.1 Level AA compliance.
*   **Color Contrast**: All text and interactive states using `--wl-accent` must meet a minimum contrast ratio of 4.5:1 against their respective backgrounds in both light and dark themes.
*   **Touch Targets**: All interactive elements (anchors, buttons, inputs) must maintain a minimum target size of 44×44 CSS pixels on touch viewports.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Target Files to Create/Modify

#### 1. `docs/assets/css/tailwind-input.css` (Modify)
*   **Type / Scope**: CSS layer, custom tokens, and component utilities.
*   **Rationale**: Centralize all design tokens into the CSS layer, establish the single accent palette, create the `.focus-ring` utility class, and define the typography scale.
*   **Proposed Changes**:
    *   Define `--wl-accent: #e6002e` and hover/subtle variations under `:root`.
    *   Define `--wl-accent: #ff3355` and hover/subtle variations under `[data-theme="dark"]`.
    *   Replace hardcoded hex values in `.btn-primary-yt`, `.demo-hint-badge`, and link variables with `var(--wl-accent)`.
    *   Declare `.focus-ring` in `@layer components` with ring, ring-offset, and outline utilities.
    *   Declare `.display-lg`, `.headline-lg`, `.title-lg`, and `.body-lg` in `@layer components`.
    *   Replace `transition: all` in `.btn-primary-yt` and `details.faq-item` with explicit transition properties (`transition-colors`, `transform`, `border-color`).

#### 2. `docs/tailwind.config.js` (Modify)
*   **Type / Scope**: Tailwind build configuration.
*   **Rationale**: Ensure the Tailwind color theme cleanly maps the `primary` color token to `var(--wl-accent)`.
*   **Proposed Changes**:
    *   Update `theme.extend.colors.primary` to `var(--wl-accent)`.
    *   Add `--radius-*` and shadow scale extensions if needed.

#### 3. `docs/_data/ui_icons.json` (Modify)
*   **Type / Scope**: Jekyll data-driven vector icon dictionary.
*   **Rationale**: Replace inline unicode glyphs and emojis with accessible, styleable SVGs and fix the user metric icon.
*   **Proposed Changes**:
    *   Add vector paths and viewBox definitions for `"close"`, `"warning"`, and `"group"`.
    *   Retain existing icons for dark-mode, light-mode, bolt, and verified.

#### 4. `docs/_includes/head.html` (Modify)
*   **Type / Scope**: Global document `<head>` template.
*   **Rationale**: Provide native theme-color matching for mobile browser address bars.
*   **Proposed Changes**:
    *   Insert `<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">`.
    *   Insert `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0f0f0f">`.

#### 5. `docs/_includes/custom-head.html` (Modify)
*   **Type / Scope**: Site header injections, preloads, and structured data.
*   **Rationale**: Eliminate font swapping delay on the LCP heading element by preloading the critical font weight.
*   **Proposed Changes**:
    *   Replace preload link for `Inter-SemiBold.woff2` with `Inter-ExtraBold.woff2` (weight 800) alongside `Inter-Regular.woff2` (weight 400).

#### 6. `docs/_includes/top-nav.html` (Modify)
*   **Type / Scope**: Site header navigation bar.
*   **Rationale**: Establish brand identity with an SVG mark, meet 44 px touch target rules, and reduce mobile header height from 110 px to ≤72 px.
*   **Proposed Changes**:
    *   Add SVG brand icon preceding the logo text; wrap logo in `<span translate="no">Watch Later button</span>`.
    *   Consolidate the mobile navigation layout to eliminate the second stacked row, using a flex row with `gap-2` and `text-sm`.
    *   Set theme toggle button dimensions to `w-11 h-11` (44×44 px minimum touch area).
    *   Apply `.focus-ring` to all interactive navigation anchors and buttons.

#### 7. `docs/_layouts/default.html` (Modify)
*   **Type / Scope**: Root site layout wrapper.
*   **Rationale**: Align document top padding with the reduced header height to eliminate excessive empty space on mobile.
*   **Proposed Changes**:
    *   Adjust main container top padding from `pt-28` to `pt-16 sm:pt-20`.

#### 8. `docs/_layouts/home.html` (Modify)
*   **Type / Scope**: Main landing page layout template.
*   **Rationale**: Elevate the interactive demo, remove template tells, clean up pill soup, and apply the typography scale.
*   **Proposed Changes**:
    *   **Hero**: Remove colored text span in H1; style H1 using `.display-lg`; prune secondary store pill soup into a compact row; update secondary CTA to anchor directly to `#demo`.
    *   **Section Reordering**: Move `#demo` section to immediately follow `#hero`.
    *   **Interactive Demo Container**: Remove disclaimers ("Demo only", "Local simulation", "Settings reset..."); replace with concise explanation; update mock YouTube video metadata with realistic titles.
    *   **How It Works**: Retain sequence steps (1, 2, 3); replace unicode `✕` with SVG `"close"` icon.
    *   **Features**: Restructure the 6-card SaaS grid into an asymmetrical 2-column feature layout; remove ALL-CAPS eyebrows.
    *   **Metrics**: Replace `accessibility-new` with SVG `"group"` icon on the active user badge.
    *   **FAQ / Community**: Remove redundant ALL-CAPS eyebrow headers; ensure `.focus-ring` on disclosure summaries.

#### 9. `docs/_layouts/post.html` & `docs/_layouts/page.html` (Modify)
*   **Type / Scope**: Jekyll post and page template layouts.
*   **Rationale**: Enforce unified typography tokens and clean up arbitrary inline utility overrides.
*   **Proposed Changes**:
    *   Apply `.headline-lg` and `.body-lg` classes to article headers.
    *   Ensure date format is clean and localized.

#### 10. `docs/updates.md` (Modify)
*   **Type / Scope**: Release notes documentation markdown file.
*   **Rationale**: Eliminate raw Tailwind `red-500` / `red-600` classes in favor of `--wl-accent` token utilities.
*   **Proposed Changes**:
    *   Replace inline arbitrary background colors with semantic badge styling.

#### 11. `tests/check-docs-puppeteer.cjs` (Modify)
*   **Type / Scope**: End-to-end regression test suite.
*   **Rationale**: Update test selectors to validate the new section sequence, mobile header height (≤72 px), and touch target dimensions.
*   **Proposed Changes**:
    *   Verify `#demo` is positioned before `#how-it-works`.
    *   Add viewport assertion verifying header height ≤72 px on 360 px width.
    *   Assert `#theme-toggle` bounding box is at least 44×44 px.

---

### Verification Plan

#### 1. Compilation & Build
*   **Tailwind CSS Build**: Run `cd docs && npm run build` (or `npm run build:css`) to verify PostCSS compilation succeeds with zero warnings and outputs `tailwind.css` < 12 KB.
*   **Jekyll Static Site Generation**: Run `bundle exec jekyll build --source docs --destination docs/_site` to verify clean markup generation with zero missing includes.

#### 2. Automated Regression Tests
*   **Puppeteer Test Suite**: Run `npm run test:docs` from repository root (`tests/check-docs-puppeteer.cjs`). All tests must pass, confirming DOM integrity, console cleanliness, and iframe connectivity.

#### 3. Lighthouse Quality Audit
*   Audit desktop and mobile profiles via Chrome DevTools Lighthouse:
    *   **Accessibility**: 100
    *   **Best Practices**: 100
    *   **SEO**: 100
    *   **Performance**: ≥98 (LCP < 500 ms, CLS = 0.00)

#### 4. Touch Target & Responsive Geometry Verification
*   **Mobile Viewport (360×640 px)**:
    *   Inspect fixed header height via DevTools element metrics: must measure ≤72 px.
    *   Inspect `#theme-toggle` bounding client rect: must measure ≥44×44 px.
    *   Inspect store badges and anchor links: must measure ≥44 px in at least one dimension with adequate inter-element spacing.
*   **Narrow Viewport (320 px)**:
    *   Verify zero horizontal overflow (`document.documentElement.scrollWidth === window.innerWidth`).

#### 5. Keyboard Navigation & A11y Verification
*   Tab through the entire page from top to bottom.
*   Confirm `.focus-ring` is visible on all interactive elements (links, buttons, disclosure summaries, iframe controls).
*   Toggle theme with keyboard (`Enter` / `Space`); confirm theme switch persists across reloads and syncs inside the demo iframe.

--------------------------------------------------------------------------------

<!-- Provenance: Indicates initial structural drafting via EGM. -->

*Drafted with EGM*
